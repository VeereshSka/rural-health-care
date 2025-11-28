import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2, MapPin, Phone, Building, Languages } from 'lucide-react';
import type { RosterDoctor } from '../types';
import {
  addDoctorToRoster,
  deleteDoctorFromRoster,
  getDoctorRoster,
  resetRoster,
  subscribeToRoster,
} from '../lib/doctorRoster';

const emptyForm: Partial<RosterDoctor> = {
  name: '',
  specialty: '',
  city: '',
  state: 'Karnataka',
  hospital: '',
  phone: '',
  languages: ['Kannada'],
  mode: 'Teleconsult',
};

const AdminDoctorManager: React.FC = () => {
  const [roster, setRoster] = useState<RosterDoctor[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [filterCity, setFilterCity] = useState('All');
  const [filterSpecialty, setFilterSpecialty] = useState('All');

  useEffect(() => {
    setRoster(getDoctorRoster());
    const unsubscribe = subscribeToRoster(() => {
      setRoster(getDoctorRoster());
    });
    return unsubscribe;
  }, []);

  const cities = useMemo(
    () => ['All', ...new Set(roster.map((doc) => doc.city))],
    [roster]
  );

  const specialties = useMemo(
    () => ['All', ...new Set(roster.map((doc) => doc.specialty))],
    [roster]
  );

  const filtered = roster.filter((doc) => {
    const cityMatch = filterCity === 'All' || doc.city === filterCity;
    const specialtyMatch = filterSpecialty === 'All' || doc.specialty === filterSpecialty;
    return cityMatch && specialtyMatch;
  });

  const handleInput = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
    field: keyof RosterDoctor
  ) => {
    const value = e.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleLanguages = (value: string) => {
    const tokens = value
      .split(',')
      .map((token) => token.trim())
      .filter(Boolean);
    setForm((prev) => ({ ...prev, languages: tokens }));
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.specialty || !form.city || !form.hospital) {
      alert('Fill name, specialty, city, and hospital to add a doctor.');
      return;
    }
    const newDoctor: RosterDoctor = {
      id: `DOC-${Date.now()}`,
      name: form.name!,
      specialty: form.specialty!,
      status: 'Available',
      avatarUrl: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(form.name!)}`,
      location: `${form.city}, ${form.state ?? 'Karnataka'}`,
      phone: form.phone || '+91 90000 00000',
      hospital: form.hospital!,
      city: form.city!,
      state: form.state || 'Karnataka',
      mode: (form.mode as RosterDoctor['mode']) || 'Teleconsult',
      languages: form.languages?.length ? form.languages : ['Kannada'],
      rating: 4.5,
    };
    addDoctorToRoster(newDoctor);
    setForm(emptyForm);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Remove this doctor from the curated roster?')) {
      deleteDoctorFromRoster(id);
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.4em] text-white/60">Curated Network</p>
          <h2 className="text-2xl font-bold text-white">Admin Doctor Roster</h2>
        </div>
        <div className="flex flex-wrap gap-3">
          <select
            value={filterCity}
            onChange={(e) => setFilterCity(e.target.value)}
            className="rounded-2xl bg-white/10 border border-white/20 px-4 py-2 text-sm"
          >
            {cities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
          <select
            value={filterSpecialty}
            onChange={(e) => setFilterSpecialty(e.target.value)}
            className="rounded-2xl bg-white/10 border border-white/20 px-4 py-2 text-sm"
          >
            {specialties.map((spec) => (
              <option key={spec} value={spec}>
                {spec}
              </option>
            ))}
          </select>
          <button
            onClick={() => resetRoster()}
            className="rounded-2xl border border-white/20 px-4 py-2 text-sm text-white/80 hover:bg-white/10"
          >
            Reset to defaults
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-6">
        <div className="space-y-4">
          {filtered.length === 0 && (
            <p className="text-sm text-white/70">No doctors match the current filters.</p>
          )}
          {filtered.map((doctor) => (
            <article
              key={doctor.id}
              className="rounded-3xl border border-white/15 bg-white/5 p-5 text-white flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-lg font-semibold">{doctor.name}</p>
                  <p className="text-sm text-white/70">{doctor.specialty}</p>
                </div>
                <button
                  onClick={() => handleDelete(doctor.id)}
                  className="rounded-full bg-red-500/10 text-red-300 p-2 hover:bg-red-500/20"
                  aria-label="Delete doctor"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-white/70">
                <p className="flex items-center gap-2"><MapPin className="h-4 w-4" /> {doctor.city}, {doctor.state}</p>
                <p className="flex items-center gap-2"><Building className="h-4 w-4" /> {doctor.hospital}</p>
                <p className="flex items-center gap-2"><Phone className="h-4 w-4" /> {doctor.phone}</p>
                <p className="flex items-center gap-2"><Languages className="h-4 w-4" /> {doctor.languages.join(', ')}</p>
              </div>
              <div className="flex items-center justify-between text-xs text-white/60">
                <span>Mode: {doctor.mode}</span>
                <span>Rating: {doctor.rating.toFixed(1)}</span>
              </div>
            </article>
          ))}
        </div>

        <form onSubmit={handleAdd} className="rounded-3xl border border-white/15 bg-white/5 p-5 text-sm text-white space-y-4">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-white/60">Add Doctor</p>
            <h3 className="text-xl font-semibold">New roster entry</h3>
          </div>
          <div>
            <label className="block text-xs text-white/60">Full name</label>
            <input
              type="text"
              value={form.name ?? ''}
              onChange={(e) => handleInput(e, 'name')}
              className="w-full rounded-2xl bg-black/30 border border-white/10 p-3"
              placeholder="Dr. Kavya Rao"
            />
          </div>
          <div>
            <label className="block text-xs text-white/60">Specialty</label>
            <input
              type="text"
              value={form.specialty ?? ''}
              onChange={(e) => handleInput(e, 'specialty')}
              className="w-full rounded-2xl bg-black/30 border border-white/10 p-3"
              placeholder="Dermatology"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-white/60">City</label>
              <input
                type="text"
                value={form.city ?? ''}
                onChange={(e) => handleInput(e, 'city')}
                className="w-full rounded-2xl bg-black/30 border border-white/10 p-3"
                placeholder="Belagavi"
              />
            </div>
            <div>
              <label className="block text-xs text-white/60">State</label>
              <input
                type="text"
                value={form.state ?? 'Karnataka'}
                onChange={(e) => handleInput(e, 'state')}
                className="w-full rounded-2xl bg-black/30 border border-white/10 p-3"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs text-white/60">Hospital / Facility</label>
            <input
              type="text"
              value={form.hospital ?? ''}
              onChange={(e) => handleInput(e, 'hospital')}
              className="w-full rounded-2xl bg-black/30 border border-white/10 p-3"
              placeholder="District General Hospital"
            />
          </div>
          <div>
            <label className="block text-xs text-white/60">Phone</label>
            <input
              type="tel"
              value={form.phone ?? ''}
              onChange={(e) => handleInput(e, 'phone')}
              className="w-full rounded-2xl bg-black/30 border border-white/10 p-3"
              placeholder="+91 98xxx xxxxx"
            />
          </div>
          <div>
            <label className="block text-xs text-white/60">Languages (comma separated)</label>
            <input
              type="text"
              value={form.languages?.join(', ') ?? ''}
              onChange={(e) => handleLanguages(e.target.value)}
              className="w-full rounded-2xl bg-black/30 border border-white/10 p-3"
              placeholder="Kannada, English"
            />
          </div>
          <div>
            <label className="block text-xs text-white/60">Consultation Mode</label>
            <select
              value={form.mode ?? 'Teleconsult'}
              onChange={(e) => handleInput(e, 'mode')}
              className="w-full rounded-2xl bg-black/30 border border-white/10 p-3"
            >
              <option value="Teleconsult">Teleconsult</option>
              <option value="In-Person">In-Person</option>
            </select>
          </div>
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-sky-500/90 py-3 text-sm font-semibold shadow-lg shadow-sky-500/30"
          >
            <Plus className="h-4 w-4" /> Add doctor to roster
          </button>
        </form>
      </div>
    </section>
  );
};

export default AdminDoctorManager;
