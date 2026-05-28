package online.faramita.backend;

import org.mybatis.spring.annotation.MapperScan;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
@MapperScan({
    "online.faramita.backend.auth.mapper",
    "online.faramita.backend.guide.mapper",
    "online.faramita.backend.media.mapper"
})
public class FaramitaBackendApplication {

    public static void main(String[] args) {
        SpringApplication.run(FaramitaBackendApplication.class, args);
    }
}
