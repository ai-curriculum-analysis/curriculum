package edu.ifsp.curriculum.dto.response

import org.springframework.data.domain.Page

data class PageResponse<T>(
    val content: List<T>,
    val page: Int,
    val size: Int,
    val totalElements: Long,
    val totalPages: Int,
) {
    companion object {
        fun <T : Any> from(p: Page<T>) =
            PageResponse(
                p.content,
                p.number,
                p.size,
                p.totalElements,
                p.totalPages
            )
    }
}
