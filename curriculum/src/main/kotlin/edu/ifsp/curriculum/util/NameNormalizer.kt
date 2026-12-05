package edu.ifsp.curriculum.util

object NameNormalizer {
    fun normalize(value: String): String =
        value.replace(
            Regex("[\\p{Cc}\\p{Z}\\s]+"),
            " ",
        )
            .trim()
            .lowercase()
            .split(" ")
            .joinToString(" ") { word ->
                word.replaceFirstChar { it.uppercase() }
            }
}
