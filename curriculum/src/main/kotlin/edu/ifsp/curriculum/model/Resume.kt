package edu.ifsp.curriculum.model

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.EnumType
import jakarta.persistence.Enumerated
import jakarta.persistence.FetchType
import jakarta.persistence.GeneratedValue
import jakarta.persistence.GenerationType
import jakarta.persistence.Id
import jakarta.persistence.JoinColumn
import jakarta.persistence.ManyToOne
import jakarta.persistence.Table
import java.time.Instant
import java.util.UUID

@Entity
@Table(name = "resumes")
class Resume(
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    val id: UUID? = null,

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "job_id", nullable = false, updatable = false)
    val job: Job,

    @Column(name = "original_filename", nullable = false, updatable = false, length = 255)
    val originalFilename: String,

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    var status: ResumeStatus,

    @Column(name = "page_count", nullable = false, updatable = false)
    val pageCount: Int,

    @Column(name = "extracted_text", updatable = false, columnDefinition = "TEXT")
    val extractedText: String?,

    @Column(name = "pdf_content", nullable = false, updatable = false)
    val pdfContent: ByteArray,

    @Column(name = "created_at", nullable = false, updatable = false)
    val createdAt: Instant = Instant.now(),
)
