import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { toObservable } from '@angular/core/rxjs-interop';
import { AuthService } from './auth.service';
import * as signalR from '@microsoft/signalr';

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private readonly apiUrl = 'https://localhost:5001/api/notifications';
  private hubConnection: signalR.HubConnection | null = null;
  
  notifications = signal<Notification[]>([]);
  unreadCount = signal(0);

  constructor(private http: HttpClient, private authService: AuthService) {
    // Keep unread count synchronized
    toObservable(this.authService.currentUser).subscribe(user => {
      if (user) {
        this.loadNotifications();
        this.startSignalRConnection(user.id);
      } else {
        this.stopSignalRConnection();
        this.notifications.set([]);
        this.unreadCount.set(0);
      }
    });
  }

  loadNotifications(): void {
    this.http.get<Notification[]>(this.apiUrl).subscribe({
      next: (data) => {
        this.notifications.set(data);
        this.updateUnreadCount();
      }
    });
  }

  markAsRead(id: string): Observable<Notification> {
    return this.http.put<Notification>(`${this.apiUrl}/${id}/read`, {});
  }

  private updateUnreadCount(): void {
    const unread = this.notifications().filter(n => !n.isRead).length;
    this.unreadCount.set(unread);
  }

  private startSignalRConnection(userId: string): void {
    this.stopSignalRConnection();

    const token = this.authService.accessToken();
    
    // Connect directly to gateway routing /hub/notifications
    this.hubConnection = new signalR.HubConnectionBuilder()
      .withUrl(`https://localhost:5001/hub/notifications?access_token=${token}&userId=${userId}`, {
        skipNegotiation: true,
        transport: signalR.HttpTransportType.WebSockets
      })
      .withAutomaticReconnect()
      .build();

    this.hubConnection.start()
      .then(() => console.log('SignalR Notification connection established.'))
      .catch(err => console.error('Error starting SignalR connection:', err));

    this.hubConnection.on('ReceiveNotification', (notification: Notification) => {
      // Prepend the new notification
      const current = [notification, ...this.notifications()];
      this.notifications.set(current);
      this.updateUnreadCount();
      
      // Use browser notification if permitted
      if (Notification.permission === 'granted') {
        new window.Notification(notification.title, { body: notification.message });
      }
    });

    // Request desktop notification permissions
    if ('Notification' in window && Notification.permission === 'default') {
      window.Notification.requestPermission();
    }
  }

  private stopSignalRConnection(): void {
    if (this.hubConnection) {
      this.hubConnection.stop();
      this.hubConnection = null;
    }
  }
}
