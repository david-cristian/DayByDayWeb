import type { Objective } from './objective';
import type { Task } from './task';

export type InvitationStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED';

export interface GroupMember {
    id: number;
    username: string;
    firstName?: string;
    lastName?: string;
}

export interface Group {
    id: number;
    name: string;
    adminId?: number;
    members?: GroupMember[];
    tasks?: Task[];
    objectives?: Objective[];
}

export interface GroupInvitation {
    id: number;
    groupId: number;
    groupName: string;
    inviterUsername?: string;
    status: InvitationStatus;
}