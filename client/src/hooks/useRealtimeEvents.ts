import { useEffect, useRef } from 'react';
import { Client, type IMessage } from '@stomp/stompjs';

export interface RealtimeEvent<T = unknown> {
    type: string;
    entityId: number;
    groupId: number | null;
    payload: T;
}

export function useRealtimeEvents(
    userId: number | undefined,
    token: string | null,
    groupIds: number[],
    onEvent: (event: RealtimeEvent) => void
) {
    const onEventRef = useRef(onEvent);
    onEventRef.current = onEvent;

    const groupIdsKey = groupIds.join(',');

    useEffect(() => {
        if (!userId || !token) return;

        const ids = groupIdsKey ? groupIdsKey.split(',').map(Number) : [];

        const client = new Client({
            brokerURL: import.meta.env.VITE_WS_URL || 'ws://localhost:8080/ws',
            connectHeaders: {
                Authorization: `Bearer ${token}`,
            },
            reconnectDelay: 5000,
            onConnect: () => {
                const handleMessage = (message: IMessage) => {
                    const parsed = JSON.parse(message.body) as RealtimeEvent;
                    onEventRef.current(parsed);
                };

                client.subscribe(`/topic/users/${userId}`, handleMessage);

                ids.forEach((gId) => {
                    client.subscribe(`/topic/groups/${gId}`, handleMessage);
                });
            },
        });

        client.activate();

        return () => {
            client.deactivate();
        };
    }, [userId, token, groupIdsKey]);
}