import { Link, Route, Routes } from 'react-router-dom';
import Feed from './features/posts/Feed';
import Dashboard from './features/posts/Dashboard';
import CreatePost from './features/posts/CreatePost';
import Account from './features/accounts/Account';
import Availability from './features/availability/Availability';
import CampusMap from './features/map/CampusMap';
import Preferences from './features/notifications/Preferences';
export default function App() {
 return <><header><Link to="/">TerpBites</Link><nav><Link to="/">Feed</Link><Link to="/map">Map</Link><Link to="/dashboard">Dashboard</Link><Link to="/preferences">Alerts</Link><Link to="/account">Account</Link></nav></header><main><Routes>
 <Route path="/" element={<Feed/>}/><Route path="/dashboard" element={<Dashboard/>}/><Route path="/posts/create" element={<CreatePost/>}/><Route path="/account" element={<Account/>}/><Route path="/availability" element={<Availability/>}/><Route path="/map" element={<CampusMap/>}/><Route path="/preferences" element={<Preferences/>}/></Routes></main></>;
}
