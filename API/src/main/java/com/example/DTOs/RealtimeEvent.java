package com.example.DTOs;

public record RealtimeEvent(
        String type,
        Long entityId,
        Long groupId,
        Object payload
) {}
