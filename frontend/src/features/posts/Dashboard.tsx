import { Link } from 'react-router-dom';
import DashboardAvailability from '../availability/DashboardAvailability';
export default function Dashboard(){return <><h1>Organization dashboard</h1><p>TODO: officer-only post management and editing.</p><Link to="/posts/create">Create post</Link><DashboardAvailability/></>;}
