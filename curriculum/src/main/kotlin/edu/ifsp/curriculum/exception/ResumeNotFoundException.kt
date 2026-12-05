package edu.ifsp.curriculum.exception

import org.springframework.http.HttpStatus
import org.springframework.web.server.ResponseStatusException

class ResumeNotFoundException : ResponseStatusException(HttpStatus.NOT_FOUND, "Resume not found")