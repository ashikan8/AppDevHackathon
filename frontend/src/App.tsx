import { Link, Route, Routes } from 'react-router-dom';
import Feed from './features/posts/Feed';
import Dashboard from './features/posts/Dashboard';
import CreatePost from './features/posts/CreatePost';
import Account from './features/accounts/Account';
import Login from './features/accounts/Login';
import OrganizationPage from './features/accounts/OrganizationPage';
import AuthGate from './features/accounts/AuthGate';
import { RequireAuth, RequireOfficer } from './features/accounts/RequireAuth';
import { useAuth } from './features/accounts/auth';
import Availability from './features/availability/Availability';
import CampusMap from './features/map/CampusMap';
import Preferences from './features/notifications/Preferences';
export default function App() {
 const { user } = useAuth();
 return <AuthGate><header><Link to="/">TerpBites</Link><nav><Link to="/">Feed</Link><Link to="/map">Map</Link><Link to="/dashboard">Dashboard</Link><Link to="/preferences">Alerts</Link>{user ? <Link to="/account">{user.display_name}</Link> : <Link to="/login">Log in</Link>}</nav></header><main><Routes>
 <Route path="/" element={<Feed/>}/><Route path="/dashboard" element={<RequireOfficer><Dashboard/></RequireOfficer>}/><Route path="/posts/create" element={<RequireOfficer><CreatePost/></RequireOfficer>}/><Route path="/login" element={<Login/>}/><Route path="/account" element={<RequireAuth><Account/></RequireAuth>}/><Route path="/organizations/:id" element={<OrganizationPage/>}/><Route path="/availability" element={<Availability/>}/><Route path="/map" element={<CampusMap/>}/><Route path="/preferences" element={<RequireAuth><Preferences/></RequireAuth>}/></Routes></main></AuthGate>;
}
