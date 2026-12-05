package edu.ifsp.curriculum.repository

import edu.ifsp.curriculum.model.Job
import org.springframework.data.domain.Page
import org.springframework.data.domain.Pageable
import org.springframework.data.jpa.repository.EntityGraph
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.stereotype.Repository
import java.util.UUID

@Repository
interface JobRepository : JpaRepository<Job, UUID> {
    fun findAllByOwnerIdOrderByCreatedAtDesc(ownerId: UUID, pageable: Pageable): Page<Job>

    @EntityGraph(attributePaths = ["requirements"])
    fun findByIdAndOwnerId(id: UUID, ownerId: UUID): Job?

    fun existsByIdAndOwnerId(jobId: UUID, ownerId: UUID): Boolean
}
