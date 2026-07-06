package online.faramita.backend.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Path;
import java.nio.file.Paths;

@Configuration
public class MediaWebConfig implements WebMvcConfigurer {

    private final StorageProperties storageProperties;

    public MediaWebConfig(StorageProperties storageProperties) {
        this.storageProperties = storageProperties;
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String rootPath = storageProperties.getRootPath();
        if (rootPath == null || rootPath.isBlank()) {
            return;
        }

        Path absoluteRoot = Paths.get(rootPath, "gallery").toAbsolutePath().normalize();
        String location = absoluteRoot.toUri().toString();
        registry.addResourceHandler("/gallery/files/**")
            .addResourceLocations(location);
    }
}
