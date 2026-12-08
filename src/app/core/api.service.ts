import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ConfigService } from './config.service';
import { SessionService } from './session.service';

export type Base = 'common' | 'motor' | 'admin';

@Injectable({ providedIn: 'root' })
export class ApiService {
  constructor(private http: HttpClient, private config: ConfigService, private session: SessionService) {}

  private url(base: Base, path: string) {
    const c = this.config.cfg;
    const root = base === 'motor' ? c.MotorApiUrl : base === 'admin' ? c.ApiUrl1 : c.CommonApiUrl;
    return root + path;
  }
  private headers(): HttpHeaders {
    const t = this.session.token;
    return t ? new HttpHeaders({ Authorization: 'Bearer ' + t }) : new HttpHeaders();
  }

  post<T = any>(base: Base, path: string, body: any): Observable<T> {
    return this.http.post<T>(this.url(base, path), body, { headers: this.headers() });
  }
  /** Anonymous call (used for the authenticate / doauth token request). */
  postAnon<T = any>(base: Base, path: string, body: any): Observable<T> {
    return this.http.post<T>(this.url(base, path), body);
  }
  get<T = any>(base: Base, path: string): Observable<T> {
    return this.http.get<T>(this.url(base, path), { headers: this.headers() });
  }
  /** Same multipart contract the working B2C portal uses: parts "File" and "Req ". */
  upload<T = any>(path: string, req: any, file: File): Observable<T> {
    const fd = new FormData();
    fd.append('File', file);
    fd.append('Req ', JSON.stringify(req));
    return this.http.post<T>(this.url('common', path), fd, { headers: this.headers() });
  }
}
