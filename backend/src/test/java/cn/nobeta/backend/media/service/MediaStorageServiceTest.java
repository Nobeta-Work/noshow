package cn.nobeta.backend.media.service;

import cn.nobeta.backend.config.StorageProperties;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class MediaStorageServiceTest {

    @TempDir
    Path storageRoot;

    @Test
    void savesFilesInSharedDateDirectoryWithSixCharacterId() throws Exception {
        StorageProperties properties = new StorageProperties();
        properties.setRootPath(storageRoot.toString());
        MediaStorageService storageService = new MediaStorageService(properties);
        MockMultipartFile file = new MockMultipartFile("file", "image.png", "image/png", new byte[]{1, 2, 3});

        MediaStorageService.StoredObject stored = storageService.save(file, ".png");

        assertTrue(stored.storageKey().matches("\\d{4}/\\d{2}/\\d{2}/[0-9a-f]{6}\\.png"));
        assertEquals(storageRoot.resolve(stored.storageKey()), stored.path());
        assertTrue(Files.exists(stored.path()));
    }
}
