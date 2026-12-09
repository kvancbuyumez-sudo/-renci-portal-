import JSZip from 'jszip';

export interface ExtractedExcelImages {
  /** Images mapped by 0-based data row index in sheet (0 = first data row after header) */
  byRowIndex: Map<number, string>;
  /** Images mapped by original media file name (e.g. 'image1.png') */
  byFileName: Map<string, string>;
  /** All images in chronological order */
  allImages: string[];
}

/**
 * Extracts embedded images from an .xlsx file using JSZip.
 * Parses Excel drawing xml anchors to associate images with specific rows,
 * or collects all media files.
 */
export async function extractImagesFromXlsx(arrayBuffer: ArrayBuffer): Promise<ExtractedExcelImages> {
  const result: ExtractedExcelImages = {
    byRowIndex: new Map(),
    byFileName: new Map(),
    allImages: []
  };

  try {
    const zip = await JSZip.loadAsync(arrayBuffer);

    // 1. Collect all media files from xl/media/
    const mediaFiles = new Map<string, string>(); // relative target (e.g. 'media/image1.png') -> dataUrl
    const mediaEntries = Object.keys(zip.files).filter((path) =>
      path.startsWith('xl/media/') && !zip.files[path].dir
    );

    for (const path of mediaEntries) {
      const file = zip.files[path];
      const filename = path.replace('xl/media/', '').toLowerCase();
      const ext = filename.split('.').pop() || 'png';
      const mime =
        ext === 'jpg' || ext === 'jpeg'
          ? 'image/jpeg'
          : ext === 'png'
          ? 'image/png'
          : ext === 'webp'
          ? 'image/webp'
          : ext === 'gif'
          ? 'image/gif'
          : 'image/png';

      const base64 = await file.async('base64');
      const dataUrl = `data:${mime};base64,${base64}`;

      mediaFiles.set(`media/${filename}`, dataUrl);
      mediaFiles.set(`../media/${filename}`, dataUrl);
      result.byFileName.set(filename, dataUrl);
      result.allImages.push(dataUrl);
    }

    if (result.allImages.length === 0) {
      return result;
    }

    // 2. Parse drawing relationships: xl/drawings/_rels/drawing*.xml.rels
    const relsEntries = Object.keys(zip.files).filter((path) =>
      path.startsWith('xl/drawings/_rels/drawing') && path.endsWith('.rels')
    );

    // Map drawing file to its rId -> target map
    const drawingRels = new Map<string, Map<string, string>>();

    for (const relsPath of relsEntries) {
      const text = await zip.files[relsPath].async('string');
      const drawingPath = relsPath
        .replace('_rels/', '')
        .replace('.rels', '');
      
      const rIdMap = new Map<string, string>();
      // Match: <Relationship Id="rId1" Type="..." Target="../media/image1.png"/>
      const relRegex = /<Relationship[^>]*Id="([^"]+)"[^>]*Target="([^"]+)"/g;
      let match;
      while ((match = relRegex.exec(text)) !== null) {
        const id = match[1];
        const target = match[2].toLowerCase().replace(/\\/g, '/');
        // Find dataUrl from mediaFiles
        const cleanTarget = target.startsWith('/') ? target.substring(1) : target;
        const dataUrl =
          mediaFiles.get(cleanTarget) ||
          mediaFiles.get(`media/${cleanTarget.split('/').pop()}`) ||
          mediaFiles.get(`../media/${cleanTarget.split('/').pop()}`);

        if (dataUrl) {
          rIdMap.set(id, dataUrl);
        }
      }
      drawingRels.set(drawingPath, rIdMap);
    }

    // 3. Parse drawings: xl/drawings/drawing*.xml to extract row coordinates
    const drawingEntries = Object.keys(zip.files).filter(
      (path) => path.startsWith('xl/drawings/drawing') && path.endsWith('.xml')
    );

    for (const drawingPath of drawingEntries) {
      const rels = drawingRels.get(drawingPath);
      if (!rels) continue;

      const text = await zip.files[drawingPath].async('string');
      // Look for twoCellAnchor or oneCellAnchor blocks
      // In drawingML, <xdr:from><xdr:col>X</xdr:col><xdr:row>Y</xdr:row></xdr:from>
      // and <a:blip r:embed="rId1"/>
      const anchorRegex = /<(?:xdr:)?(?:twoCellAnchor|oneCellAnchor)[^>]*>([\s\S]*?)<\/(?:xdr:)?(?:twoCellAnchor|oneCellAnchor)>/g;
      let anchorMatch;
      while ((anchorMatch = anchorRegex.exec(text)) !== null) {
        const anchorXml = anchorMatch[1];
        
        // Extract row
        const rowMatch = /<(?:xdr:)?from>[\s\S]*?<(?:xdr:)?row>(\d+)<\/(?:xdr:)?row>/i.exec(anchorXml);
        // Extract embed id
        const blipMatch = /(?:r:embed|embed)="([^"]+)"/i.exec(anchorXml);

        if (rowMatch && blipMatch) {
          const excelRow = parseInt(rowMatch[1], 10);
          const rId = blipMatch[1];
          const dataUrl = rels.get(rId);
          if (dataUrl) {
            // Excel row 0 is usually header, so row 1 is data index 0
            const dataRowIndex = Math.max(0, excelRow - 1);
            result.byRowIndex.set(dataRowIndex, dataUrl);
          }
        }
      }
    }

    // 4. Also check modern Excel cellimages: xl/cellimages.xml
    if (zip.files['xl/cellimages.xml'] && zip.files['xl/_rels/cellimages.xml.rels']) {
      try {
        const relsText = await zip.files['xl/_rels/cellimages.xml.rels'].async('string');
        const cellRels = new Map<string, string>();
        const relRegex = /<Relationship[^>]*Id="([^"]+)"[^>]*Target="([^"]+)"/g;
        let match;
        while ((match = relRegex.exec(relsText)) !== null) {
          const id = match[1];
          const target = match[2].toLowerCase().replace(/\\/g, '/');
          const dataUrl =
            mediaFiles.get(target) ||
            mediaFiles.get(`media/${target.split('/').pop()}`) ||
            mediaFiles.get(`../media/${target.split('/').pop()}`);
          if (dataUrl) {
            cellRels.set(id, dataUrl);
          }
        }

        const cellImagesXml = await zip.files['xl/cellimages.xml'].async('string');
        const picRegex = /<etc:cellImage[^>]*>([\s\S]*?)<\/etc:cellImage>/g;
        let picMatch;
        let cellIdx = 0;
        while ((picMatch = picRegex.exec(cellImagesXml)) !== null) {
          const blip = /(?:r:embed|embed)="([^"]+)"/i.exec(picMatch[1]);
          if (blip && cellRels.has(blip[1])) {
            const dataUrl = cellRels.get(blip[1])!;
            if (!result.byRowIndex.has(cellIdx)) {
              result.byRowIndex.set(cellIdx, dataUrl);
            }
            cellIdx++;
          }
        }
      } catch (e) {
        // continue if cellimages parse fails
      }
    }

    // 5. If byRowIndex has nothing but allImages has items, assign chronologically to rows
    if (result.byRowIndex.size === 0 && result.allImages.length > 0) {
      result.allImages.forEach((img, idx) => {
        result.byRowIndex.set(idx, img);
      });
    }

    return result;
  } catch (err) {
    console.warn('Could not extract embedded images from xlsx archive:', err);
    return result;
  }
}
