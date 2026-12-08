package com.polyglotmesh.script.model;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record SaveScriptRequest(
        @NotBlank(message = "Name is required")
        @Size(max = 255, message = "Name must be at most 255 characters")
        String name,

        @NotBlank(message = "Language is required")
        @Pattern(regexp = "(?i)^(java|python|javascript)$", message = "Language must be java, python, or javascript")
        String language,

        @NotBlank(message = "Code is required")
        String code) {
}
