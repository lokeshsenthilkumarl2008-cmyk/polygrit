package com.polyglotmesh.script.service;

import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Objects;

import org.springframework.lang.NonNull;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import com.polyglotmesh.exception.ResourceNotFoundException;
import com.polyglotmesh.script.entity.SavedScript;
import com.polyglotmesh.script.model.SaveScriptRequest;
import com.polyglotmesh.script.repository.SavedScriptRepository;

@Service
public class SavedScriptService {

    private final SavedScriptRepository repository;

    public SavedScriptService(SavedScriptRepository repository) {
        this.repository = repository;
    }

    public List<SavedScript> findAll() {
        return repository.findAll(Sort.by(Sort.Direction.DESC, "updatedAt"));
    }

    public SavedScript create(SaveScriptRequest request) {
        SavedScript script = new SavedScript();
        apply(script, request);
        return repository.save(script);
    }

    public SavedScript update(@NonNull String id, @NonNull SaveScriptRequest request) {
        SavedScript script = Objects.requireNonNull(repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Saved script not found: " + id)));
        apply(script, request);
        return repository.save(script);
    }

    public void delete(@NonNull String id) {
        if (!repository.existsById(id)) {
            throw new ResourceNotFoundException("Saved script not found: " + id);
        }
        repository.deleteById(id);
    }

    private void apply(SavedScript script, SaveScriptRequest request) {
        script.setName(request.name().trim());
        script.setLanguage(request.language().trim().toLowerCase(Locale.ROOT));
        script.setCode(request.code());
        script.setUpdatedAt(Instant.now());
    }
}
