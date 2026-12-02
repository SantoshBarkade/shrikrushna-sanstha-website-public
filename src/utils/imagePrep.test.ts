import { test, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateTargetDimensions,
  shouldResizeImage,
  prepareImageForUpload,
  isHeicFile,
} from '../admin/shared/imagePrep.ts';

describe('imagePrep unit tests', () => {
  describe('calculateTargetDimensions', () => {
    it('returns same dimensions when within maxDimension', () => {
      const res = calculateTargetDimensions(1200, 800, 2000);
      assert.equal(res.width, 1200);
      assert.equal(res.height, 800);
      assert.equal(res.resized, false);
    });

    it('scales down landscape images when width exceeds maxDimension', () => {
      const res = calculateTargetDimensions(4000, 3000, 2000);
      assert.equal(res.width, 2000);
      assert.equal(res.height, 1500);
      assert.equal(res.resized, true);
    });

    it('scales down portrait images when height exceeds maxDimension', () => {
      const res = calculateTargetDimensions(3000, 4000, 2000);
      assert.equal(res.width, 1500);
      assert.equal(res.height, 2000);
      assert.equal(res.resized, true);
    });

    it('scales down square images correctly', () => {
      const res = calculateTargetDimensions(3000, 3000, 2000);
      assert.equal(res.width, 2000);
      assert.equal(res.height, 2000);
      assert.equal(res.resized, true);
    });

    it('handles zero or negative dimensions safely', () => {
      const res = calculateTargetDimensions(0, 0, 2000);
      assert.ok(res.width >= 1);
      assert.ok(res.height >= 1);
      assert.equal(res.resized, false);
    });
  });

  describe('shouldResizeImage', () => {
    it('triggers resize if file size exceeds threshold', () => {
      const file = { size: 2 * 1024 * 1024, name: 'large.jpg', type: 'image/jpeg' };
      assert.equal(shouldResizeImage(file, undefined, 2000, 1.5 * 1024 * 1024), true);
    });

    it('does not trigger resize if file is small and within bounds', () => {
      const file = { size: 500 * 1024, name: 'small.jpg', type: 'image/jpeg' };
      assert.equal(shouldResizeImage(file, { width: 800, height: 600 }, 2000, 1.5 * 1024 * 1024), false);
    });

    it('triggers resize if dimensions exceed maxDimension even if file size is small', () => {
      const file = { size: 500 * 1024, name: 'wide.jpg', type: 'image/jpeg' };
      assert.equal(shouldResizeImage(file, { width: 2500, height: 1000 }, 2000, 1.5 * 1024 * 1024), true);
    });
  });

  describe('prepareImageForUpload non-image bypass', () => {
    it('bypasses PDF files completely', async () => {
      const pdfBlob = new Blob(['%PDF-1.4'], { type: 'application/pdf' });
      const pdfFile = new File([pdfBlob], 'document.pdf', { type: 'application/pdf' });
      const res = await prepareImageForUpload(pdfFile);
      assert.equal(res, pdfFile);
    });

    it('bypasses video files completely', async () => {
      const videoBlob = new Blob(['ftypmp4'], { type: 'video/mp4' });
      const videoFile = new File([videoBlob], 'video.mp4', { type: 'video/mp4' });
      const res = await prepareImageForUpload(videoFile);
      assert.equal(res, videoFile);
    });

    it('detects HEIC files by filename extension', async () => {
      const file = new File([new Uint8Array([1, 2, 3])], 'photo.heic', { type: '' });
      assert.equal(await isHeicFile(file), true);
    });

    it('detects HEIC files by MIME type', async () => {
      const file = new File([new Uint8Array([1, 2, 3])], 'photo.dat', { type: 'image/heic' });
      assert.equal(await isHeicFile(file), true);
    });

    it('detects HEIC files by ftyp box brand bytes even with .jpg extension', async () => {
      // 00 00 00 20 ftyp heic
      const bytes = new Uint8Array(24);
      bytes[0] = 0x00; bytes[1] = 0x00; bytes[2] = 0x00; bytes[3] = 0x18;
      bytes[4] = 0x66; bytes[5] = 0x74; bytes[6] = 0x79; bytes[7] = 0x70; // ftyp
      bytes[8] = 0x68; bytes[9] = 0x65; bytes[10] = 0x69; bytes[11] = 0x63; // heic
      const file = new File([bytes], 'cam_photo.jpg', { type: 'image/jpeg' });
      assert.equal(await isHeicFile(file), true);
    });

    it('rejects HEIC upload with UNSUPPORTED_HEIC code', async () => {
      const file = new File([new Uint8Array([1, 2, 3])], 'photo.heic', { type: 'image/heic' });
      await assert.rejects(
        async () => {
          await prepareImageForUpload(file);
        },
        (err: any) => {
          assert.equal(err.code, 'UNSUPPORTED_HEIC');
          assert.ok(err.message.includes('HEIC'));
          return true;
        }
      );
    });
  });
});
