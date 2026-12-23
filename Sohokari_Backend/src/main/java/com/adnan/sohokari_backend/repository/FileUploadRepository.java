package com.adnan.sohokari_backend.repository;

import com.adnan.sohokari_backend.model.FileUpload;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Optional;

public interface FileUploadRepository extends MongoRepository<FileUpload, String> {

    Optional<FileUpload> findByUrl(String url);
}
