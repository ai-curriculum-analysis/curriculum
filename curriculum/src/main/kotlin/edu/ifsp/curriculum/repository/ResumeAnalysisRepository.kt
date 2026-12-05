package edu.ifsp.curriculum.repository

import edu.ifsp.curriculum.model.ResumeAnalysis
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Modifying
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param
import org.springframework.stereotype.Repository
import java.util.UUID

@Repository
interface ResumeAnalysisRepository : JpaRepository<ResumeAnalysis, UUID> {
    fun findByResumeIdAndResumeJobOwnerId(resumeId: UUID, ownerId: UUID): ResumeAnalysis?

    @Modifying(flushAutomatically = true)
    @Query("delete from ResumeAnalysis a where a.resume.id = :resumeId")
    fun deleteByResumeId(@Param("resumeId") resumeId: UUID)

    @Modifying(flushAutomatically = true)
    @Query("delete from ResumeAnalysis a where a.resume.id in (select r.id from Resume r where r.job.id = :jobId)")
    fun deleteAllByJobId(@Param("jobId") jobId: UUID)
}
