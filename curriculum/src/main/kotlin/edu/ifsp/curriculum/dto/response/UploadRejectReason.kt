package edu.ifsp.curriculum.dto.response

import java.util.UUID

enum class UploadRejectReason {
    EMPTY_FILE,
    EMPTY_PDF,
    FILE_TOO_LARGE,
    NOT_A_PDF,
    ENCRYPTED,
    CORRUPT_PDF,
    TOO_MANY_PAGES,
}
