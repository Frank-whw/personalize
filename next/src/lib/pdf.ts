// Conditional import for PDF.js to avoid server-side issues
let pdfjsLib: any = null

// Only import PDF.js on the client side or when explicitly needed
async function getPdfjsLib() {
  if (pdfjsLib) return pdfjsLib
  
  if (typeof window !== 'undefined') {
    // Client-side import
    const pdfjs = await import('pdfjs-dist')
    pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'
    pdfjsLib = pdfjs
    return pdfjs
  } else {
    // Server-side: Use a mock or throw error for now
    throw new Error('PDF processing is not available on the server side. Please use client-side processing.')
  }
}

/**
 * Convert a PDF File to per-page PNG data URLs (client-side only)
 */
export async function pdfToImages(file: File, scale = 1.5): Promise<string[]> {
  if (typeof window === 'undefined') {
    throw new Error('pdfToImages can only be used on the client side')
  }

  const pdfjs = await getPdfjsLib()
  const arrayBuffer = await file.arrayBuffer()
  const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise

  const images: string[] = []
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum)
    const viewport = page.getViewport({ scale })

    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Canvas 2D context unavailable')

    canvas.width = viewport.width
    canvas.height = viewport.height

    await page.render({ canvasContext: context, viewport }).promise
    const dataUrl = canvas.toDataURL('image/png')
    images.push(dataUrl)
  }

  return images
}

/**
 * Extract text content from PDF (server-side compatible)
 */
export async function extractPdfText(buffer: ArrayBuffer): Promise<string[]> {
  const pdfjs = await getPdfjsLib()
  const pdf = await pdfjs.getDocument({ data: buffer }).promise
  const pages: string[] = []

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum)
    const textContent = await page.getTextContent()
    const pageText = textContent.items
      .map((item: any) => item.str)
      .join(' ')
    pages.push(pageText)
  }

  return pages
}

/**
 * Get PDF metadata
 */
export async function getPdfMetadata(buffer: ArrayBuffer) {
  const pdfjs = await getPdfjsLib()
  const pdf = await pdfjs.getDocument({ data: buffer }).promise
  const metadata = await pdf.getMetadata()
  
  return {
    numPages: pdf.numPages,
    title: metadata.info?.Title || '',
    author: metadata.info?.Author || '',
    subject: metadata.info?.Subject || '',
    creator: metadata.info?.Creator || '',
    producer: metadata.info?.Producer || '',
    creationDate: metadata.info?.CreationDate || null,
    modificationDate: metadata.info?.ModDate || null
  }
}