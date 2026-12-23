package com.adnan.sohokari_backend.controller;

import com.adnan.sohokari_backend.storage.FileStorage;
import com.adnan.sohokari_backend.storage.ImageType;
import com.adnan.sohokari_backend.storage.LocalFileStorage;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.nio.file.Path;

/**
 * Hands out verification documents kept on this computer, against the signed, expiring links
 * that LocalFileStorage makes. Open to anyone: the signature is the permission. With Cloudinary,
 * Cloudinary serves private files, so this answers 404.
 */
@RestController
@RequiredArgsConstructor
public class PrivateFileController {

    private final FileStorage storage;

    @GetMapping(LocalFileStorage.PRIVATE_PATH + "{key}")
    public ResponseEntity<Resource> privateFile(@PathVariable String key,
                                                @RequestParam long expires,
                                                @RequestParam String signature) {
        if (!(storage instanceof LocalFileStorage local)) {
            return ResponseEntity.notFound().build();
        }
        Path file = local.privateFile(key, expires, signature);
        MediaType type = ImageType.ofKey(key)
                .map(found -> MediaType.parseMediaType(found.mediaType()))
                .orElse(MediaType.APPLICATION_OCTET_STREAM);
        return ResponseEntity.ok()
                .contentType(type)
                .cacheControl(CacheControl.noStore())
                .body(new FileSystemResource(file));
    }
}
