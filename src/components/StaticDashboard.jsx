import React from "react";
import "./StaticDashboard.css";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import chatgptIcon from "../assets/chatgpt.png";
import claudeIcon from "../assets/claude.png";
import geminiIcon from "../assets/gemini.png";

const efficiencyData = [
  { name: '2025-Mar', value: 0, target: 0 },
  { name: '2025-Apr', value: 20, target: 50 },
  { name: '2025-May', value: 35, target: 50 },
  { name: '2025-Jun', value: 50, target: 50 },
];

export default function StaticDashboard() {
  return (
    <div className="dashboard-root full-bleed">
      {/* Top Insights Bar */}
      <div className="insights-top-bar">
        <span className="insights-label">insights</span>
      </div>
      
      {/* Sidebar with icons */}
      <aside className="sidebar">
        <div className="sidebar-icon" title="Dashboard">
          <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <rect x="3" y="3" width="7" height="9" rx="2"/>
            <rect x="14" y="3" width="7" height="5" rx="2"/>
            <rect x="14" y="12" width="7" height="9" rx="2"/>
            <rect x="3" y="16" width="7" height="5" rx="2"/>
          </svg>
        </div>
        <div className="sidebar-icon" title="Activity">
          <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
            <circle cx="9" cy="7" r="4"/>
            <path d="M22 21v-2a4 4 0 0 0-3-3.87"/>
            <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
          </svg>
        </div>
        <div className="sidebar-icon" title="Table">
          <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <rect x="3" y="3" width="18" height="18" rx="2"/>
            <line x1="3" y1="9" x2="21" y2="9"/>
            <line x1="3" y1="15" x2="21" y2="15"/>
            <line x1="9" y1="3" x2="9" y2="21"/>
            <line x1="15" y1="3" x2="15" y2="21"/>
          </svg>
        </div>
        <div className="sidebar-icon" title="Settings">
          <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="3"/>
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.09a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.09a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.09a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
          </svg>
        </div>
      </aside>
      
      {/* Main Content */}
      <div className="main-content dashboard-grid">
        {/* Top Nav (profile only) */}
        <nav className="top-nav dashboard-nav-solo">
          <div className="profile">Sid ▼</div>
        </nav>
        
        {/* Dashboard Cards Grid */}
        <div className="dashboard-main-grid">
          <div className="card card-roi">
            <h3>Return on Investment</h3>
            <p>Current Month<br /><span className="value">$0.18</span></p>
            <p>Current Quarter<br /><span className="value">$0.18</span></p>
            <p>Current Fiscal Year<br /><span className="value">$0.18</span></p>
          </div>
          
          <div className="card card-efficiency">
            <div className="card-header-row">
              <h3>Efficiency Metrics</h3>
              <span className="percent">50.00% <span className="to-date">to date</span></span>
            </div>
            <div className="chart-real">
              <ResponsiveContainer width="100%" height={90}>
                <LineChart data={efficiencyData} margin={{ left: 0, right: 0, top: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} fontSize={12} />
                  <YAxis domain={[0, 60]} axisLine={false} tickLine={false} fontSize={12} />
                  <Tooltip />
                  <Line type="monotone" dataKey="value" stroke="#22d3ee" strokeWidth={2} dot={{ r: 4 }} />
                  <Line type="monotone" dataKey="target" stroke="#6366f1" strokeWidth={2} dot={{ r: 4 }} strokeDasharray="5 5" />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="legend">
              <span className="dot current" /> Current Day
              <span className="dot target" /> Target - 50.00%
            </div>
          </div>
          
          <div className="card card-usage">
            <h3>Usage</h3>
            <div className="usage-row">
              <div>
                <div className="usage-label">Daily Active Users</div>
                <div className="usage-value">9</div>
              </div>
              <div>
                <div className="usage-label">Monthly Active Users</div>
                <div className="usage-value">24</div>
              </div>
            </div>
            <div className="usage-row">
              <div>
                <div className="usage-label">Unique Sessions Current Month</div>
                <div className="usage-value">0</div>
              </div>
            </div>
          </div>
          
          <div className="card card-activity">
            <h3>Efficiencies By Activity <span className="fy">FY '25</span></h3>
            <div className="activity-row"><span>Strategy</span><span>$0.00</span></div>
            <div className="activity-sub">Research & Market Analysis</div>
            <div className="activity-row"><span>Analytics</span><span>$0.11</span></div>
            <div className="activity-sub">Customer Feedback</div>
            <div className="activity-row"><span>Finance</span><span>$0.00</span></div>
            <div className="activity-sub">Invoice Processing</div>
            <div className="activity-row"><span>Logistics</span><span>$0.00</span></div>
            <div className="activity-sub">Logistics Management</div>
            <div className="activity-row"><span>Engineering</span><span>$0.04</span></div>
            <div className="activity-sub">Quality Assurance</div>
            <div className="activity-row"><span>Monitoring</span><span>$0.01</span></div>
            <div className="activity-sub">Performance Monitoring</div>
            <div className="activity-row"><span>Collaboration</span><span>$0.00</span></div>
          </div>
          
          <div className="card card-tokens">
            <h3>Token Consumption <span className="fy">FY '25</span></h3>
            <div className="token-row"><span><img src={chatgptIcon} alt="ChatGPT" className="llm-icon" /> ChatGPT</span><span>$3.46</span></div>
            <div className="token-row"><span><img src={claudeIcon} alt="Claude" className="llm-icon" /> Claude</span><span>$6.68</span></div>
            <div className="token-row"><span><img src={geminiIcon} alt="Gemini" className="llm-icon" /> Gemini</span><span>$0.00</span></div>
          </div>
          
          <div className="card card-team">
            <h3>Team Consumption <span className="fy">FY '25</span></h3>
            <div className="token-row"><span>GenAI</span><span>$2.93</span></div>
            <div className="token-row"><span>Miscellaneous</span><span>$8.14</span></div>
          </div>
        </div>
        
        <footer className="footer">© 2025 Opnbook. All Rights Reserved</footer>
      </div>
    </div>
  );
}