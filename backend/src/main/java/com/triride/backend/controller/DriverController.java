package com.triride.backend.controller;

import com.triride.backend.model.Driver;
import com.triride.backend.repository.DriverRepository;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/drivers")
public class DriverController {

    @Autowired
    private DriverRepository driverRepository;

    @PostConstruct
    public void seedDrivers() {
        if (driverRepository.count() == 0) {
            driverRepository.save(new Driver("Kishore", 4.9, "TN 05 AB 1234", "Auto", "Tambaram", 342, "https://i.pravatar.cc/150?img=11"));
            driverRepository.save(new Driver("Ashfaque", 4.8, "TN 22 XY 9876", "Car", "Vandalur", 512, "https://i.pravatar.cc/150?img=14"));
            driverRepository.save(new Driver("Sathish", 4.7, "TN 11 LM 4321", "Bike", "Perungalathur", 120, "https://i.pravatar.cc/150?img=33"));
            driverRepository.save(new Driver("Rahman", 4.9, "TN 07 ZX 5566", "Car", "Kilambakkam", 809, "https://i.pravatar.cc/150?img=60"));
            driverRepository.save(new Driver("Praveen", 4.6, "TN 09 ER 1122", "Auto", "Crescent College", 240, "https://i.pravatar.cc/150?img=52"));
        }
    }

    @GetMapping("/nearby")
    public ResponseEntity<List<Driver>> getNearbyDrivers(@RequestParam(required = false) String type) {
        List<Driver> drivers = driverRepository.findAll();
        if (type != null && !type.isEmpty()) {
            drivers = drivers.stream()
                             .filter(d -> d.getVehicleType().equalsIgnoreCase(type))
                             .toList();
        }
        return ResponseEntity.ok(drivers);
    }
}
