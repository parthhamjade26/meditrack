export interface PrescriptionMedicationDraft {
  name: string;
  dosage: string;
  frequency: string;
  timeOfDay: 'day' | 'night';
  notes: string;
  sourceLine: string;
}

export async function extractPrescriptionText(
  file: File,
  onProgress: (status: string, progress: number) => void,
): Promise<string> {
  let ocrWorker: Awaited<ReturnType<typeof import('tesseract.js').createWorker>> | undefined;
  const getOcrWorker = async () => {
    if (!ocrWorker) {
      const { createWorker } = await import('tesseract.js');
      ocrWorker = await createWorker('eng', 1, {
        logger: ({ status, progress }) => onProgress(status, progress),
      });
    }
    return ocrWorker;
  };

  try {
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      onProgress('Preparing image recognition', 0);
      const worker = await getOcrWorker();
      const result = await worker.recognize(file);
      return result.data.text;
    }

    onProgress('Reading PDF', 0);
    const [{ getDocument, GlobalWorkerOptions }, { default: pdfWorkerUrl }] = await Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
    ]);
    GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
    const document = await getDocument({ data: await file.arrayBuffer() }).promise;
    try {
      const pages: string[] = [];
      for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
        const page = await document.getPage(pageNumber);
        const content = await page.getTextContent();
        const selectableText = content.items
          .map((item) => ('str' in item ? `${item.str}${'hasEOL' in item && item.hasEOL ? '\n' : ' '}` : ''))
          .filter(Boolean)
          .join('')
          .trim();

        if (selectableText) {
          pages.push(selectableText);
        } else {
          const viewport = page.getViewport({ scale: 1.75 });
          const canvas = window.document.createElement('canvas');
          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);
          const context = canvas.getContext('2d');
          if (!context) throw new Error('Could not prepare this PDF page for text recognition.');
          await page.render({ canvasContext: context, viewport }).promise;
          const worker = await getOcrWorker();
          const result = await worker.recognize(canvas);
          pages.push(result.data.text);
        }

        onProgress(`Read page ${pageNumber} of ${document.numPages}`, pageNumber / document.numPages);
      }
      return pages.join('\n');
    } finally {
      await document.destroy();
    }
  } finally {
    if (ocrWorker) await ocrWorker.terminate();
  }
}

export function parsePrescriptionMedications(text: string): PrescriptionMedicationDraft[] {
  const dosagePattern = /\b\d+(?:[.,]\d+)?\s*(?:mg|mcg|μg|g|ml|iu|units?|tablets?|capsules?)\b/i;
  const candidates = text
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter((line) => line && dosagePattern.test(line))
    .filter((line) => !/^(?:take|directions?|dose|duration|after|before|daily)\b/i.test(line));
  const seen = new Set<string>();
  const drafts: PrescriptionMedicationDraft[] = [];

  for (const line of candidates) {
    const dosageMatch = line.match(dosagePattern);
    if (!dosageMatch || dosageMatch.index === undefined) continue;

    const beforeDosage = line.slice(0, dosageMatch.index);
    const afterDosage = line.slice(dosageMatch.index + dosageMatch[0].length);
    const name = (beforeDosage || afterDosage)
      .replace(/^\s*(?:rx[:.)-]?\s*)?(?:\d+[.)-]\s*)?(?:tab(?:let)?|cap(?:sule)?)[.:]?\s*/i, '')
      .replace(/\b(?:take|daily|once|twice|thrice|after|before|with|for)\b.*$/i, '')
      .replace(/[,:;–-]+$/g, '')
      .trim();
    if (!name || name.length < 2) continue;

    const normalizedName = name.toLocaleLowerCase();
    if (seen.has(normalizedName)) continue;
    seen.add(normalizedName);

    const instructions = line.toLowerCase();
    let frequency = 'Once daily';
    if (/\b(?:tid|tds|three times(?: a day| daily)?|1\s*[-–]\s*1\s*[-–]\s*1)\b/i.test(instructions)) {
      frequency = 'Three times daily';
    } else if (/\b(?:bid|bd|twice(?: a day| daily)?|every 12 hours|1\s*[-–]\s*0\s*[-–]\s*1|0\s*[-–]\s*1\s*[-–]\s*1)\b/i.test(instructions)) {
      frequency = 'Twice daily';
    } else if (/\b(?:prn|sos|as needed)\b/i.test(instructions)) {
      frequency = 'As needed';
    } else if (/\b(?:weekly|once a week)\b/i.test(instructions)) {
      frequency = 'Weekly';
    }

    const timeOfDay: 'day' | 'night' = /\b(?:night|bedtime|0\s*[-–]\s*0\s*[-–]\s*1)\b/i.test(instructions)
      ? 'night'
      : 'day';

    drafts.push({
      name,
      dosage: dosageMatch[0].replace(/\s+/g, ' '),
      frequency,
      timeOfDay,
      notes: '',
      sourceLine: line,
    });
  }

  return drafts;
}
