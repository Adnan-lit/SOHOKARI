package com.adnan.sohokari_backend.model;

import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

/** One uploaded file and who sent it, so documents sent for verification can be checked. */
@Data
@NoArgsConstructor
@Document(collection = "file_uploads")
public class FileUpload {

    @Id
    private String id;

    private String url;

    private String storageKey;

    private String ownerUserId;

    /** Set once the file has been moved to private storage. */
    private String privateKey;

    private Instant createdAt;
}
