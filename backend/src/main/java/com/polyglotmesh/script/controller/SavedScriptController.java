package com.polyglotmesh.script.controller;

import java.net.URI;
import java.util.List;

import jakarta.validation.Valid;

import org.springframework.lang.NonNull;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import com.polyglotmesh.script.entity.SavedScript;
import com.polyglotmesh.script.model.SaveScriptRequest;
import com.polyglotmesh.script.service.SavedScriptService;

@RestController
@RequestMapping("/api/scripts")
public class SavedScriptController {

    private final SavedScriptService service;

    public SavedScriptController(SavedScriptService service) {
        this.service = service;
    }

    @GetMapping
    public List<SavedScript> getAll() {
        return service.findAll();
    }

    @PostMapping
    public ResponseEntity<SavedScript> create(@Valid @RequestBody SaveScriptRequest request) {
        SavedScript saved = service.create(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(saved.getId())
                .toUri();
        return ResponseEntity.created(location).body(saved);
    }

    @PutMapping("/{id}")
    public SavedScript update(
            @PathVariable @NonNull String id,
            @Valid @RequestBody @NonNull SaveScriptRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable @NonNull String id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
