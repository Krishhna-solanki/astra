// Unit tests for the Cloudinary helpers (signature + delivery URLs).
// Run: npm run test:media
import { createHash } from "node:crypto";
import { cldUrl, kindOf, parseCloudinaryUrl, signParams, videoPoster } from "../src/lib/media/cloudinary.ts";

let failures = 0;
const ok = (cond, msg) => {
  if (!cond) failures++;
  console.log(cond ? "  PASS" : "  FAIL", msg);
};

// Example from Cloudinary's "Generating authentication signatures" docs.
const docSig = await signParams(
  { eager: "w_400,h_300,c_pad|w_260,h_200,c_crop", public_id: "sample_image", timestamp: "1315060510" },
  "abcd",
);
ok(docSig === "bfd09f95f331f558cbd1320e67aa8d488770583e", `signature matches Cloudinary docs example (${docSig})`);

// Same algorithm cross-checked with Node's crypto, params given out of order.
const params = { timestamp: "1700000000", folder: "astra/u/123", allowed_formats: "jpg,png" };
const expected = createHash("sha1").update("allowed_formats=jpg,png&folder=astra/u/123&timestamp=1700000000" + "s3cret").digest("hex");
ok((await signParams(params, "s3cret")) === expected, "params are sorted and signed with SHA-1");

const img = "https://res.cloudinary.com/astra/image/upload/v1712345678/astra/u/abc/photo-1.jpg";
const p = parseCloudinaryUrl(img);
ok(p?.cloud === "astra" && p.kind === "image" && p.publicId === "astra/u/abc/photo-1" && p.format === "jpg", "parses cloud, kind, public id, format");
ok(cldUrl(img, { width: 480 }) === "https://res.cloudinary.com/astra/image/upload/f_auto,q_auto,c_limit,w_480/astra/u/abc/photo-1.jpg", "thumbnail URL is resized and optimised");
ok(parseCloudinaryUrl(cldUrl(img, { width: 480 }))?.publicId === "astra/u/abc/photo-1", "already-transformed URL keeps the same public id");
ok(cldUrl("https://picsum.photos/seed/x/800/600") === "https://picsum.photos/seed/x/800/600", "other hosts are left unchanged");

const vid = "https://res.cloudinary.com/astra/video/upload/v1712345678/astra/u/abc/clip.mp4";
ok(videoPoster(vid) === "https://res.cloudinary.com/astra/video/upload/so_1,f_jpg,q_auto,c_limit,w_1280/astra/u/abc/clip.jpg", "video poster URL");
ok(videoPoster(img) === null && videoPoster("https://example.com/a.mp4") === null, "no poster for images or other hosts");

ok(kindOf("image/webp") === "image" && kindOf("video/mp4") === "video" && kindOf("application/pdf") === "pdf" && kindOf("text/html") === null, "file types sorted into image / video / pdf / rejected");

console.log(failures ? `\n${failures} FAILED` : "\nALL PASSED");
process.exit(failures ? 1 : 0);
