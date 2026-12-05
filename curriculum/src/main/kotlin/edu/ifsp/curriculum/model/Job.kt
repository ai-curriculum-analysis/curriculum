package edu.ifsp.curriculum.model

import edu.ifsp.curriculum.dto.request.RequirementDraft
import jakarta.persistence.CascadeType
import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.FetchType
import jakarta.persistence.GeneratedValue
import jakarta.persistence.GenerationType
import jakarta.persistence.Id
import jakarta.persistence.JoinColumn
import jakarta.persistence.ManyToOne
import jakarta.persistence.OneToMany
import jakarta.persistence.OrderBy
import jakarta.persistence.Table
import java.time.Instant
import java.util.UUID

@Entity
@Table(name = "jobs")
class Job(
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    val id: UUID? = null,

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "owner_id", nullable = false, updatable = false)
    val owner: User,

    @Column(nullable = false, length = 300)
    var title: String,

    @Column(nullable = false, columnDefinition = "TEXT")
    var description: String,

    @Column(name = "created_at", nullable = false, updatable = false)
    val createdAt: Instant = Instant.now(),

    @Column(name = "updated_at", nullable = false)
    var updatedAt: Instant = createdAt,

    @OneToMany(mappedBy = "job", cascade = [CascadeType.ALL], orphanRemoval = true)
    @OrderBy("position ASC")
    val requirements: MutableList<JobRequirement> = mutableListOf()
) {
    fun touch() {
        updatedAt = Instant.now()
    }

    fun replaceRequirements(drafts: List<RequirementDraft>) {
        requirements.clear()

        drafts.forEachIndexed { index, draft ->
            requirements.add(
                JobRequirement(
                    job = this,
                    description = draft.description,
                    mandatory = draft.mandatory,
                    position = index,
                ),
            )
        }

        touch()
    }
}
