import assert from "node:assert/strict";
import { parseShareText } from "../public/js/utils/shareLink.js";

const caption = [
  "TikTok 视频：https://www.tiktok.com/@creator/video/1234567890123456789",
  "夸克网盘：https://pan.quark.cn/s/AbC123 提取码：x7k9",
].join("\\n");

assert.equal(
  parseShareText(caption, "https://www.tiktok.com/@creator/video/1234567890123456789"),
  null,
  "Selecting a media URL must not accidentally parse another cloud-drive link",
);

const selectedShare = parseShareText(
  caption,
  "https://pan.quark.cn/s/AbC123",
);
assert.equal(selectedShare?.platform, "quark");
assert.equal(selectedShare?.shareId, "AbC123");
assert.equal(selectedShare?.password, "x7k9");
assert.equal(
  new URL(selectedShare.url).searchParams.get("pwd"),
  "x7k9",
  "The extraction code must be preserved for the selected cloud-drive URL",
);

console.log("All share-link selection tests passed!");
