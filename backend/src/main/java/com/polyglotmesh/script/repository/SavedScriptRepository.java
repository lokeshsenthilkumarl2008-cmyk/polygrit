package com.polyglotmesh.script.repository;

import org.springframework.data.mongodb.repository.MongoRepository;

import com.polyglotmesh.script.entity.SavedScript;

public interface SavedScriptRepository extends MongoRepository<SavedScript, String> {
}
