package edu.ifsp.curriculum.service

import edu.ifsp.curriculum.dto.response.UploadRejectReason

sealed interface PdfExtraction {
    class Success(val text: String, val pageCount: Int) : PdfExtraction
    class Failure(val reason: UploadRejectReason) : PdfExtraction
}
