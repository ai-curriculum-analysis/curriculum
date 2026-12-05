package edu.ifsp.curriculum.service

import edu.ifsp.curriculum.dto.response.UploadRejectReason
import org.apache.pdfbox.Loader
import org.apache.pdfbox.pdmodel.encryption.InvalidPasswordException
import org.apache.pdfbox.text.PDFTextStripper
import org.springframework.stereotype.Component

@Component
class PdfTextExtractor {
    fun extract(bytes: ByteArray, maxPages: Int): PdfExtraction =
        try {
            Loader.loadPDF(bytes).use { doc ->
                when {
                    doc.isEncrypted ->
                        PdfExtraction.Failure(UploadRejectReason.ENCRYPTED)

                    doc.numberOfPages == 0 ->
                        PdfExtraction.Failure(UploadRejectReason.EMPTY_PDF)

                    doc.numberOfPages > maxPages ->
                        PdfExtraction.Failure(UploadRejectReason.TOO_MANY_PAGES)

                    else -> {
                        val stripper = PDFTextStripper().apply { sortByPosition = true }

                        val text = stripper.getText(doc).replace("\u0000", "").trim()

                        PdfExtraction.Success(text, doc.numberOfPages)
                    }
                }
            }
        } catch (ex: InvalidPasswordException) {
            PdfExtraction.Failure(UploadRejectReason.ENCRYPTED)
        } catch (ex: Exception) {
            PdfExtraction.Failure(UploadRejectReason.CORRUPT_PDF)
        }
}
