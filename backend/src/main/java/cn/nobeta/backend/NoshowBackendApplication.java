package cn.nobeta.backend;

import org.mybatis.spring.annotation.MapperScan;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
@MapperScan({
    "cn.nobeta.backend.auth.mapper",
    "cn.nobeta.backend.guide.mapper",
    "cn.nobeta.backend.media.mapper"
})
public class NoshowBackendApplication {

    public static void main(String[] args) {
        SpringApplication.run(NoshowBackendApplication.class, args);
    }
}
