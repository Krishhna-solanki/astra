// Database tests: runs the real migration on PGlite (Postgres in WASM) with a small
// stand-in for Supabase's auth schema and roles, then checks RLS and workflow rules.
// Run: npm run test:db
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const db = new PGlite();
let failures = 0;
const ok = (cond, msg) => {
  if (!cond) failures++;
  console.log(cond ? "  PASS" : "  FAIL", msg);
};

// --- Supabase stand-in -------------------------------------------------------
await db.exec(`
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}');
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema public, auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  -- Supabase default privileges
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on sequences to anon, authenticated;
  alter default privileges in schema public grant execute on functions to anon, authenticated;
  -- Supabase Storage stand-in (bucket list, objects with RLS, folder helper)
  create schema storage;
  grant usage on schema storage to anon, authenticated;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets, name text,
    owner uuid default auth.uid(), unique (bucket_id, name));
  alter table storage.objects enable row level security;
  grant all on storage.objects to anon, authenticated;
  create function storage.foldername(name text) returns text[] language sql immutable as
    $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
  grant execute on function storage.foldername(text) to anon, authenticated;
`);
for (const f of readdirSync(join(root, "migrations")).sort()) {
  await db.exec(readFileSync(join(root, "migrations", f), "utf8"));
}
console.log("migration applied");

// --- helpers -----------------------------------------------------------------
async function signUp(email, name = "") {
  const r = await db.query(`insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id`, [email, { name }]);
  return r.rows[0].id;
}
/** Run SQL as a signed-in user (or anon when uid is null), like PostgREST does. */
async function as(uid, sql, params = []) {
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [uid ?? ""]);
    await tx.exec(`set local role ${uid ? "authenticated" : "anon"}`);
    return tx.query(sql, params);
  });
}
async function expectError(promise, code, msg) {
  try {
    await promise;
    ok(false, `${msg} (no error)`);
  } catch (e) {
    ok(String(e.message).includes(code), `${msg} → ${e.message.split("\n")[0]}`);
  }
}
const body = "<p>" + "यह खबर का मुख्य भाग है जिसमें पर्याप्त शब्द हैं। ".repeat(3) + "</p>";
const draft = (slug, extra = {}) => ({
  slug, category: "local", hi: { title: "सागर में नया बस स्टैंड शुरू", subtitle: "", excerpt: "", bodyHtml: body },
  en: null, tags: ["सागर"], media: [], coverMediaId: null, flags: { breaking: true, exclusive: false }, ...extra,
});

// --- users -------------------------------------------------------------------
const superId = await signUp("owner@example.com");
await db.query(`select bootstrap_super_admin('owner@example.com')`);
const editorId = await signUp("editor@example.com", "Editor");
const repId = await signUp("rep@example.com", "Reporter");
const rep2Id = await signUp("rep2@example.com");

console.log("1. Sign-up and registration");
const prof = await as(repId, `select role, status from profiles where id = $1`, [repId]);
ok(prof.rows[0]?.role === "reporter" && prof.rows[0]?.status === "pending", "new sign-up is a pending reporter");
await expectError(as(repId, `select bootstrap_super_admin('rep@example.com')`), "permission denied", "client cannot call bootstrap_super_admin");
await expectError(as(repId, `select log_activity('x','system',null,'{}')`), "permission denied", "client cannot write the activity log directly");
await expectError(as(repId, `select complete_registration('रवि पटेल','', 'सागर','सागर','', 'aadhaar_masked','12AB','a.png','s.png')`), "ASTRA:invalid_input", "Aadhaar needs 4 digits");
await as(repId, `select complete_registration('रवि पटेल','9800000000','सागर','सागर','', 'aadhaar_masked','4821','a.png','s.png')`);
const ver = await as(repId, `select status, doc_last4 from verifications where user_id = $1`, [repId]);
ok(ver.rows[0].status === "pending" && ver.rows[0].doc_last4 === "4821", "registration submitted for verification");
await expectError(as(repId, `update profiles set role = 'super_admin' where id = $1`, [repId]).then((r) => { if (r.affectedRows === 0) throw new Error("blocked by RLS (0 rows)"); }), "blocked", "reporter cannot make himself super admin");
await expectError(as(repId, `insert into articles (slug, category, author_id) values ('x','local',$1)`, [repId]), "row-level security", "direct article insert blocked");

console.log("2. Pending reporter");
await expectError(as(repId, `select save_article(null, $1)`, [draft("pending-story")]), "ASTRA:account_inactive", "pending reporter cannot write");
const others = await as(repId, `select count(*)::int n from profiles`);
ok(others.rows[0].n === 1, "reporter sees only own profile");

console.log("3. Staff setup by super admin");
await expectError(as(editorId, `select review_verification($1, true, '')`, [repId]), "ASTRA:forbidden", "non-staff cannot verify");
await db.query(`update verifications set status='approved' where user_id=$1; `.replace("$1", `'${editorId}'`));
await as(superId, `select set_user_status($1, 'active')`, [editorId]);
await as(superId, `select set_user_role($1, 'editor')`, [editorId]);
const ed = await as(editorId, `select role, status from profiles where id = $1`, [editorId]);
ok(ed.rows[0].role === "editor" && ed.rows[0].status === "active", "editor role given");
await expectError(as(superId, `select set_user_role($1, 'reporter')`, [superId]), "ASTRA:forbidden", "super admin cannot change own role");

console.log("4. Verification → active, but no card yet");
await as(superId, `select review_verification($1, true, '')`, [repId]);
const rp = await as(repId, `select status, card_no from profiles where id = $1`, [repId]);
ok(rp.rows[0].status === "active" && rp.rows[0].card_no === null, "approved: active, no card before payment");
const id1 = (await as(repId, `select save_article(null, $1) id`, [draft("bus-stand")])).rows[0].id;
ok(!!id1, "active reporter can save a draft");
const flags = await as(repId, `select is_breaking from articles where id = $1`, [id1]);
ok(flags.rows[0].is_breaking === false, "reporter cannot set breaking flag");
await expectError(as(repId, `select submit_article($1)`, [id1]), "ASTRA:card_required", "no card → cannot submit");

console.log("5. Payment issues card");
await expectError(as(editorId, `select record_payment($1,'manual_upi','401234567890')`, [repId]), "ASTRA:forbidden", "editor cannot record payments");
await expectError(as(superId, `select record_payment($1,'manual_upi','123')`, [repId]), "ASTRA:invalid_utr", "UTR must be 12 digits");
await expectError(as(superId, `select record_payment($1,'manual_upi','401234567890')`, [rep2Id]), "ASTRA:verify_first", "unverified reporter cannot pay");
await as(superId, `select record_payment($1,'manual_upi','401234567890')`, [repId]);
const pay = await as(repId, `select base_amount, gst_amount, total from payments where user_id = $1`, [repId]);
ok(Number(pay.rows[0].total) === 99 && Number(pay.rows[0].gst_amount) === 0, "no GSTIN → ₹99, no GST");
const card = await as(repId, `select card_no from profiles where id = $1`, [repId]);
ok(/^AST-\d{4}-0001$/.test(card.rows[0].card_no), "card issued: " + card.rows[0].card_no);
await expectError(as(superId, `select record_payment($1,'manual_upi','401234567890')`, [repId]), "ASTRA:duplicate_reference", "duplicate UTR blocked");
await as(superId, `select update_billing(99, 18, '23ABCDE1234F1Z5', 'astra@upi')`);
await as(superId, `select record_payment($1,'cash','')`, [repId]);
const pay2 = await as(superId, `select gst_amount, total, period_end from payments where user_id = $1 order by created_at desc, period_end desc limit 1`, [repId]);
ok(Number(pay2.rows[0].gst_amount) === 17.82 && Number(pay2.rows[0].total) === 116.82, "with GSTIN → ₹99 + ₹17.82 GST = ₹116.82");
const sub = await as(repId, `select valid_till from subscriptions where user_id = $1`, [repId]);
const days = (new Date(sub.rows[0].valid_till) - Date.now()) / 86_400_000;
ok(days > 59 && days < 61, `second payment extends to ~60 days (${days.toFixed(1)})`);
await expectError(as(superId, `select update_billing(99, 18, 'BAD', '')`), "ASTRA:invalid_gstin", "invalid GSTIN rejected");
const repPays = await as(rep2Id, `select count(*)::int n from payments`);
ok(repPays.rows[0].n === 0, "reporters cannot see others' payments");

console.log("6. Article workflow");
await as(repId, `select submit_article($1)`, [id1]);
await expectError(as(repId, `select save_article($1, $2)`, [id1, draft("bus-stand")]), "ASTRA:forbidden", "reporter cannot edit while in review");
await expectError(as(repId, `select review_article($1,'publish','')`, [id1]), "ASTRA:forbidden", "reporter cannot publish");
const anonBefore = await as(null, `select count(*)::int n from articles`);
ok(anonBefore.rows[0].n === 0, "public cannot see unpublished news");
await expectError(as(editorId, `select review_article($1,'changes','ok')`, [id1]), "ASTRA:note_required", "send-back needs a note");
await as(editorId, `select review_article($1,'changes','कृपया स्रोत जोड़ें')`, [id1]);
const mediaId = "00000000-0000-4000-8000-000000000001";
await as(repId, `select save_article($1, $2)`, [id1, draft("bus-stand", {
  media: [{ id: mediaId, type: "image", source: "upload", url: "https://picsum.photos/seed/x/800/500", caption: "फोटो" }],
  coverMediaId: mediaId,
  en: { title: "New bus stand opens in Sagar", subtitle: "", excerpt: "", bodyHtml: "<p>English body text that is long enough to pass.</p>" },
})]);
await as(repId, `select submit_article($1)`, [id1]);
await as(editorId, `select review_article($1,'publish','')`, [id1]);
const pub = await as(null, `select a.status, a.cover_media_id, (select count(*)::int from article_translations t where t.article_id = a.id) langs,
  (select count(*)::int from article_media m where m.article_id = a.id) media from articles a`);
ok(pub.rows.length === 1 && pub.rows[0].status === "published" && pub.rows[0].langs === 2 && pub.rows[0].media === 1 && pub.rows[0].cover_media_id === mediaId,
  "published story (hi+en, 1 photo, cover) is public");
await expectError(as(repId, `select delete_article($1)`, [id1]), "ASTRA:forbidden", "reporter cannot delete published story");
await expectError(as(repId, `select save_article(null, $1)`, [draft("bus-stand")]), "ASTRA:slug_taken", "duplicate slug blocked");
await expectError(as(repId, `select save_article(null, $1)`, [draft("Bad Slug")]), "ASTRA:invalid_slug", "invalid slug blocked");

console.log("7. Suspension");
await as(superId, `select set_user_status($1, 'suspended')`, [repId]);
await expectError(as(repId, `select save_article(null, $1)`, [draft("after-suspend")]), "ASTRA:account_inactive", "suspended reporter cannot write");
const valid = await as(superId, `select card_valid($1) v`, [repId]);
ok(valid.rows[0].v === false, "suspended → card not valid");
await expectError(as(editorId, `select set_user_status($1, 'active')`, [repId]), "ASTRA:forbidden", "editor cannot reactivate");

console.log("8. Library, categories, activity");
await as(editorId, `insert into media_library (type, source, url, title, added_by) values ('image','upload','https://picsum.photos/x','फाइल फोटो',$1)`, [editorId]);
await expectError(as(rep2Id, `insert into media_library (type, source, url, title, added_by) values ('image','upload','https://x.com/a.jpg','x',$1)`, [rep2Id]), "row-level security", "reporter cannot add to library");
await as(superId, `select move_category('india', 1)`);
const cats = await as(null, `select slug from categories order by position, slug limit 3`);
ok(cats.rows.map((r) => r.slug).join(",") === "madhya-pradesh,local,india", "category moved down");
await expectError(as(editorId, `select update_category('india','भारत','India',true)`), "ASTRA:forbidden", "editor cannot edit categories");
const logEditor = await as(editorId, `select count(*)::int n from activity_log`);
const logSuper = await as(superId, `select count(*)::int n, array_agg(distinct action) a from activity_log`);
ok(logEditor.rows[0].n === 0 && logSuper.rows[0].n >= 10, `activity log visible only to managers (${logSuper.rows[0].n} entries)`);
const people = await as(editorId, `select count(*)::int n from people`);
ok(people.rows[0].n === 4, "bylines (names) visible to signed-in staff");
await expectError(as(null, `select * from people`), "permission denied", "bylines not exposed to anonymous");

console.log("9. Card verification (QR)");
const code = (await as(repId, `select card_code from profiles where id = $1`, [repId])).rows[0].card_code;
ok(/^[a-f0-9]{20}$/.test(code ?? ""), "card got a random verification code with its first payment");
let vc = await as(null, `select * from verify_card($1)`, [code]);
ok(vc.rows[0]?.status === "suspended" && vc.rows[0].card_no === card.rows[0].card_no, "public check shows a suspended card as suspended");
await as(superId, `select set_user_status($1, 'active')`, [repId]);
vc = await as(null, `select * from verify_card($1)`, [code]);
ok(vc.rows[0]?.status === "valid" && vc.rows[0].name === "रवि पटेल" && !("email" in vc.rows[0]), "public check: valid, shows only card details");
vc = await as(null, `select * from verify_card($1)`, [card.rows[0].card_no]);
ok(vc.rows.length === 0, "card number alone does not open the check (needs the QR code)");
vc = await as(null, `select * from verify_card('0000000000aaaaaaaaaa')`);
ok(vc.rows.length === 0, "unknown code → no card");
const anonCodes = await as(null, `select card_code from profiles`);
ok(anonCodes.rows.length === 0, "anonymous cannot read codes from profiles (RLS: 0 rows)");

console.log("10. Private ID files");
const rep3Id = await signUp("rep3@example.com", "Rep Three");
const put = (uid, path) => as(uid, `insert into storage.objects (bucket_id, name) values ('id-docs', $1)`, [path]);
await put(rep3Id, `${rep3Id}/doc-1.png`);
await put(rep3Id, `${rep3Id}/selfie-1.png`);
ok(true, "new reporter uploads ID files into own folder");
await expectError(put(rep3Id, `${rep2Id}/doc-x.png`), "row-level security", "cannot upload into someone else's folder");
await put(rep2Id, `${rep2Id}/doc-2.png`);
const seen3 = await as(rep3Id, `select count(*)::int n from storage.objects`);
ok(seen3.rows[0].n === 2, "reporter sees only own ID files");
const seenSuper = await as(superId, `select count(*)::int n from storage.objects`);
const seenEditor = await as(editorId, `select count(*)::int n from storage.objects`);
ok(seenSuper.rows[0].n === 3 && seenEditor.rows[0].n === 0, "super admin can open ID files, editor cannot");
await expectError(as(rep3Id, `select complete_registration('Rep Three','', 'भोपाल','भोपाल','', 'voter_id','AB12',$1,$2)`, [`${rep2Id}/doc-2.png`, `${rep3Id}/selfie-1.png`]),
  "ASTRA:invalid_input", "registration cannot point at another user's file");
await as(rep3Id, `select complete_registration('Rep Three','', 'भोपाल','भोपाल','', 'voter_id','AB12',$1,$2)`, [`${rep3Id}/doc-1.png`, `${rep3Id}/selfie-1.png`]);
await expectError(put(rep3Id, `${rep3Id}/doc-late.png`), "row-level security", "no more uploads once submitted for review");
const delRep = await as(rep3Id, `delete from storage.objects where name like $1`, [`${rep3Id}/%`]);
ok(delRep.affectedRows === 0, "reporter cannot delete ID files");
await expectError(as(superId, `select clear_id_files($1)`, [rep3Id]), "ASTRA:wrong_status", "files kept until a decision is made");
await as(superId, `select review_verification($1, true, '')`, [rep3Id]);
await expectError(as(editorId, `select clear_id_files($1)`, [rep3Id]), "ASTRA:forbidden", "editor cannot remove ID files");
const delSuper = await as(superId, `delete from storage.objects where name like $1`, [`${rep3Id}/%`]);
await as(superId, `select clear_id_files($1)`, [rep3Id]);
const v3 = await as(superId, `select doc_file_name, selfie_file_name, doc_last4 from verifications where user_id = $1`, [rep3Id]);
ok(delSuper.affectedRows === 2 && v3.rows[0].doc_file_name === null && v3.rows[0].doc_last4 === "AB12", "after approval: files deleted, last-4 kept");

console.log("11. Public news (website)");
const sid = (await as(superId, `select save_article(null, $1) id`, [draft("sports-final", { category: "sports", flags: { breaking: false, exclusive: true },
  en: { title: "Title only, no English text", subtitle: "", excerpt: "", bodyHtml: "" } })])).rows[0].id;
await as(superId, `select review_article($1,'publish','')`, [sid]);
await as(superId, `select save_article(null, $1)`, [draft("still-a-draft", { category: "sports" })]);
const all = (await as(null, `select news_cards() j`)).rows[0].j;
ok(all.total === 2 && all.items.map((i) => i.slug).join(",") === "sports-final,bus-stand", `anonymous list: published only, newest first (${all.items.map((i) => i.slug)})`);
const bus = all.items.find((i) => i.slug === "bus-stand");
ok(bus.author === "रवि पटेल" && bus.en?.title === "New bus stand opens in Sagar" && bus.cover?.url.startsWith("https://") && bus.images === 1 && bus.videos === 0,
  "card has byline name, English version, cover and media counts");
ok(!JSON.stringify(all).includes("@") && !("author_id" in bus), "no email or user id in public cards");
const sports = all.items.find((i) => i.slug === "sports-final");
ok(sports.en === null && sports.exclusive === true, "English title without English text → Hindi only");
const cat = (await as(null, `select news_cards('sports', 12, 0) j`)).rows[0].j;
ok(cat.total === 1 && cat.items[0].slug === "sports-final", "category filter");
const page2 = (await as(null, `select news_cards(null, 1, 1) j`)).rows[0].j;
ok(page2.total === 2 && page2.items.length === 1 && page2.items[0].slug === "bus-stand", "paging (limit/offset)");
const art = (await as(null, `select news_article('BUS-STAND') j`)).rows[0].j;
ok(art?.hi.bodyHtml.includes("मुख्य भाग") && art.media.length === 1 && art.coverMediaId === mediaId && art.author.name === "रवि पटेल" && art.author.key.length === 12,
  "article: text, media, cover, byline");
ok(!JSON.stringify(art).includes(repId), "article does not expose the author's user id");
const hidden = (await as(null, `select news_article('still-a-draft') j`)).rows[0].j;
ok(hidden === null, "draft is not readable by slug");
await as(superId, `select review_article($1,'archive','')`, [sid]);
const afterArchive = (await as(null, `select news_cards() j, news_article('sports-final') a`)).rows[0];
ok(afterArchive.j.total === 1 && afterArchive.a === null, "archived story leaves the website");
await as(superId, `select update_category('sports','खेल-कूद','Sports',false)`);
const cl = (await as(null, `select news_categories() j`)).rows[0].j;
const sp = cl.find((c) => c.slug === "sports");
ok(cl.length === 11 && sp.hi === "खेल-कूद" && sp.visible === false, "categories with names, order and visibility");
await expectError(as(null, `select news_card(a) from articles a`), "permission denied", "internal card helper not callable directly");

console.log("12. Videos and Shorts");
const vid = (slug, extra = {}) => ({ slug, format: "video", category: "local", source: "youtube", url: "https://www.youtube.com/watch?v=aqz-KE-bpKQ",
  poster: "", durationSec: 125, hi: { title: "ग्राउंड रिपोर्ट", description: "विवरण" }, en: { title: "", description: "" }, ...extra });
await expectError(as(rep2Id, `select save_video(null, $1)`, [vid("rep-video")]), "ASTRA:forbidden", "reporter cannot add videos");
const v1 = (await as(editorId, `select save_video(null, $1) id`, [vid("ground-report", { en: { title: "Ground report", description: "About" } })])).rows[0].id;
await expectError(as(editorId, `select save_video(null, $1)`, [vid("ground-report")]), "ASTRA:slug_taken", "duplicate video slug");
await expectError(as(editorId, `select save_video(null, $1)`, [vid("bad-yt", { url: "https://evil.com/watch?v=x" })]), "ASTRA:invalid_url", "YouTube source must be a YouTube link");
await expectError(as(editorId, `select save_video(null, $1)`, [vid("http-link", { source: "upload", url: "http://x.com/a.mp4" })]), "ASTRA:invalid_url", "https only");
await expectError(as(editorId, `select save_video(null, $1)`, [vid("long-short", { format: "short", durationSec: 200 })]), "ASTRA:short_too_long", "Short longer than 3 minutes refused");
await expectError(as(editorId, `select save_video(null, $1)`, [vid("no-title", { hi: { title: " ", description: "" } })]), "ASTRA:title_required", "title required");
const s1 = (await as(editorId, `select save_video(null, $1) id`, [vid("metro-short", { format: "short", source: "upload", durationSec: 45,
  url: "https://res.cloudinary.com/demo/video/upload/v1/astra/s.mp4", poster: "https://res.cloudinary.com/demo/video/upload/so_1/astra/s.jpg" })])).rows[0].id;
let pubV = (await as(null, `select news_videos('video') j`)).rows[0].j;
ok(pubV.total === 0, "drafts not public");
const anonTable = await as(null, `select count(*)::int n from videos`);
ok(anonTable.rows[0].n === 0, "videos table not readable by visitors");
await as(editorId, `select set_video_status($1, 'published')`, [v1]);
await as(editorId, `select set_video_status($1, 'published')`, [s1]);
pubV = (await as(null, `select news_videos('video') j`)).rows[0].j;
const pubS = (await as(null, `select news_videos('short') j`)).rows[0].j;
ok(pubV.total === 1 && pubV.items[0].slug === "ground-report" && pubV.items[0].en.title === "Ground report" && pubV.items[0].author === "Editor" && pubV.items[0].durationSec === 125,
  "published video listed with English title, byline, duration");
ok(pubS.total === 1 && pubS.items[0].format === "short" && pubS.items[0].en === null && pubS.items[0].poster.includes("so_1"), "short listed separately (Hindi only)");
ok(!JSON.stringify(pubV).includes(editorId), "no user id in public video data");
const one = (await as(null, `select news_video('GROUND-REPORT') j`)).rows[0].j;
ok(one?.slug === "ground-report", "single video by slug");
await as(editorId, `select save_video($1, $2)`, [v1, vid("renamed-slug", { hi: { title: "नया शीर्षक", description: "" } })]);
const kept = (await as(null, `select news_video('ground-report') j`)).rows[0].j;
ok(kept?.hi.title === "नया शीर्षक", "published video keeps its address when edited");
await as(editorId, `select set_video_status($1, 'archived')`, [v1]);
ok((await as(null, `select news_video('ground-report') j`)).rows[0].j === null, "archived video leaves the site");
await expectError(as(editorId, `select delete_video($1)`, [v1]), "ASTRA:forbidden", "editor cannot delete a once-published video");
await as(superId, `select delete_video($1)`, [v1]);
const vlog = await as(superId, `select array_agg(distinct action) a from activity_log where target_type = 'video'`);
ok(["video.create", "video.publish", "video.archive", "video.delete"].every((a) => vlog.rows[0].a.includes(a)), "video actions logged");
await expectError(as(null, `select news_video_json(v) from videos v`), "permission denied", "internal video helper not callable");

console.log("13. E-paper and sitemap");
const PDF = "https://res.cloudinary.com/demo/image/upload/v1/astra/epaper/ed-1.pdf";
const edition = (date, extra = {}) => ({ date, pdfUrl: PDF, pages: 8, hi: { title: "सुबह का संस्करण" }, en: { title: "" }, ...extra });
await expectError(as(rep2Id, `select save_epaper(null, $1)`, [edition("2026-12-10")]), "ASTRA:forbidden", "reporter cannot add an e-paper");
const e1 = (await as(editorId, `select save_epaper(null, $1) id`, [edition("2026-12-10")])).rows[0].id;
await expectError(as(editorId, `select save_epaper(null, $1)`, [edition("2026-12-10")]), "ASTRA:edition_taken", "one edition per date");
await expectError(as(editorId, `select save_epaper(null, $1)`, [edition("2026-12-11", { pdfUrl: "https://evil.com/x.pdf" })]), "ASTRA:invalid_url", "PDF must be on Cloudinary");
await expectError(as(editorId, `select save_epaper(null, $1)`, [edition("2026-12-11", { pdfUrl: "https://res.cloudinary.com/demo/image/upload/v1/a.jpg" })]), "ASTRA:invalid_url", "must be a PDF");
await expectError(as(editorId, `select save_epaper(null, $1)`, [edition("2099-01-01")]), "ASTRA:invalid_date", "no far-future editions");
await expectError(as(editorId, `select save_epaper(null, $1)`, [edition("2026-12-12", { pages: 0 })]), "ASTRA:invalid_input", "page count checked");
ok((await as(null, `select news_epapers() j`)).rows[0].j.total === 0, "draft edition not public");
ok((await as(null, `select count(*)::int n from epapers`)).rows[0].n === 0, "epapers table not readable by visitors");
await as(editorId, `select set_epaper_status($1, 'published')`, [e1]);
const eds = (await as(null, `select news_epapers() j`)).rows[0].j;
ok(eds.total === 1 && eds.items[0].date === "2026-12-10" && eds.items[0].pages === 8 && eds.items[0].pdfUrl === PDF, "published edition listed");
ok((await as(null, `select news_epaper('2026-12-10') j`)).rows[0].j?.titleHi === "सुबह का संस्करण", "edition by date");
ok((await as(null, `select news_epaper('2026-13-45') j`)).rows[0].j === null && (await as(null, `select news_epaper('x') j`)).rows[0].j === null, "bad dates return nothing (no error)");
await as(editorId, `select save_epaper($1, $2)`, [e1, edition("2026-12-09", { pages: 12 })]);
ok((await as(null, `select news_epaper('2026-12-10') j`)).rows[0].j?.pages === 12, "published edition keeps its date when edited");
await expectError(as(editorId, `select delete_epaper($1)`, [e1]), "ASTRA:forbidden", "editor cannot delete a published edition");

const exists = async (k, v) => (await as(null, `select public_page_exists($1, $2) b`, [k, v])).rows[0].b;
ok((await exists("news", "bus-stand")) && !(await exists("news", "still-a-draft")) && !(await exists("news", "nope")), "page check: published story yes, draft/missing no");
ok(!(await exists("video", "ground-report")) && !(await exists("video", "metro-short")), "page check: archived video and Shorts have no video page");
ok((await exists("epaper", "2026-12-10")) && !(await exists("epaper", "2026-12-11")) && !(await exists("other", "x")), "page check: edition by date; unknown kind no");
const sm = (await as(null, `select news_sitemap() j`)).rows[0].j;
const liveSlugs = (await as(null, `select news_cards(null, 100, 0) j`)).rows[0].j.items.map((i) => i.slug);
ok(sm.articles.map((a) => a.slug).join() === liveSlugs.join() && sm.articles.find((a) => a.slug === "bus-stand")?.titleEn === "New bus stand opens in Sagar",
  `sitemap: exactly the published stories (${liveSlugs}), English title when written`);
ok(sm.videos.length === 0 && sm.epapers.length === 1 && sm.epapers[0].date === "2026-12-10", "sitemap: videos and editions");
ok(!JSON.stringify(sm).includes("still-a-draft") && !JSON.stringify(sm).includes(editorId), "sitemap: no drafts, no user ids");
await as(superId, `select delete_epaper($1)`, [e1]);
const elog = await as(superId, `select array_agg(distinct action) a from activity_log where target_type = 'epaper'`);
ok(["epaper.create", "epaper.save", "epaper.publish", "epaper.delete"].every((a) => elog.rows[0].a.includes(a)), "e-paper actions logged");

console.log(failures ? `\n${failures} FAILED` : "\nALL PASSED");
process.exit(failures ? 1 : 0);
