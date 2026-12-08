package com.polyglotmesh.script.controller;

import com.polyglotmesh.exception.ResourceNotFoundException;
import com.polyglotmesh.script.entity.SavedScript;
import com.polyglotmesh.script.model.SaveScriptRequest;
import com.polyglotmesh.script.service.SavedScriptService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;

import org.springframework.lang.NonNull;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(SavedScriptController.class)
class SavedScriptControllerTest {

    private static final @NonNull MediaType JSON = new MediaType("application", "json");

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private SavedScriptService service;

    @Test
    void listReturnsSavedScripts() throws Exception {
        when(service.findAll()).thenReturn(List.of(script("script-1", "demo")));

        mockMvc.perform(get("/api/scripts"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value("script-1"))
                .andExpect(jsonPath("$[0].name").value("demo"))
                .andExpect(jsonPath("$[0].language").value("python"));
    }

    @Test
    void createReturnsCreatedScriptAndLocation() throws Exception {
        when(service.create(new SaveScriptRequest("demo", "python", "print(1)")))
                .thenReturn(script("script-1", "demo"));

        mockMvc.perform(post("/api/scripts")
                        .contentType(JSON)
                        .content("{\"name\":\"demo\",\"language\":\"python\",\"code\":\"print(1)\"}"))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", "http://localhost/api/scripts/script-1"))
                .andExpect(jsonPath("$.id").value("script-1"));
    }

    @Test
    void updateReturnsUpdatedScript() throws Exception {
        when(service.update("script-1", new SaveScriptRequest("updated", "python", "print(2)")))
                .thenReturn(script("script-1", "updated"));

        mockMvc.perform(put("/api/scripts/script-1")
                        .contentType(JSON)
                        .content("{\"name\":\"updated\",\"language\":\"python\",\"code\":\"print(2)\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("updated"));
    }

    @Test
    void deleteReturnsNoContent() throws Exception {
        doNothing().when(service).delete("script-1");

        mockMvc.perform(delete("/api/scripts/script-1"))
                .andExpect(status().isNoContent());
    }

    @Test
    void invalidScriptIsRejected() throws Exception {
        mockMvc.perform(post("/api/scripts")
                        .contentType(JSON)
                        .content("{\"name\":\" \",\"language\":\"ruby\",\"code\":\"print(1)\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").exists());
    }

    @Test
    void missingScriptReturnsNotFound() throws Exception {
        doThrow(new ResourceNotFoundException("Saved script not found: missing"))
                .when(service).delete("missing");

        mockMvc.perform(delete("/api/scripts/missing"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("Saved script not found: missing"));
    }

    private SavedScript script(String id, String name) {
        SavedScript script = new SavedScript();
        script.setId(id);
        script.setName(name);
        script.setLanguage("python");
        script.setCode("print(1)");
        script.setUpdatedAt(Instant.parse("2026-01-01T00:00:00Z"));
        return script;
    }
}
