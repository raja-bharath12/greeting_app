package com.wishora.controller;

import com.wishora.service.StorageService;
import com.wishora.service.StorageService.StoredAsset;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/media")
public class MediaController {

    private final StorageService storageService;

    public MediaController(StorageService storageService) {
        this.storageService = storageService;
    }

    @PostMapping("/upload")
    public StoredAsset upload(@RequestParam("file") MultipartFile file,
                              @RequestParam(defaultValue = "photos") String folder) {
        return storageService.store(file, folder);
    }
}
