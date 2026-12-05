package edu.ifsp.curriculum.repository

import edu.ifsp.curriculum.model.Resume
import edu.ifsp.curriculum.model.ResumeStatus
import org.springframework.data.domain.Page
import org.springframework.data.domain.Pageable
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Modifying
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param
import org.springframework.stereotype.Repository
import java.util.UUID

@Repository
interface ResumeRepository : JpaRepository<Resume, UUID> {
    fun findAllByJobIdAndJobOwnerIdOrderByCreatedAtDesc(
        jobId: UUID,
        ownerId: UUID,
        pageable: Pageable,
    ): Page<ResumeSummaryView>

    fun findByIdAndJobOwnerId(id: UUID, ownerId: UUID): Resume?

    @Modifying(flushAutomatically = true)
    @Query("delete from Resume r where r.job.id = :jobId")
    fun deleteAllByJobId(@Param("jobId") jobId: UUID)

    fun findFirstByStatusOrderByCreatedAtAsc(status: ResumeStatus): Resume?

    @Modifying(flushAutomatically = true)
    @Query(
        """
        update Resume r set r.status = :newStatus
        where r.id = :id and r.status = :expectedStatus
        """
    )
    fun transitionStatus(
        @Param("id") id: UUID,
        @Param("expectedStatus") expectedStatus: ResumeStatus,
        @Param("newStatus") newStatus: ResumeStatus,
    ): Int
}
