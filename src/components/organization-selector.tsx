"use client";

import { useState } from "react";
import type { AuthorizedOrganization } from "@/lib/organization-discovery-contract";

/**
 * Presentation only. Items must originate from the authenticated server adapter.
 * Selecting an organization does not grant authorization or fetch business data.
 */
export function OrganizationSelector({ organizations }: { organizations: AuthorizedOrganization[] }) {
  const [selectedId, setSelectedId] = useState("");
  if (organizations.length === 0) {
    return <section aria-label="Organizações disponíveis" className="rounded-2xl border border-white/15 p-6">
      <h2 className="text-xl font-semibold">Organizações autorizadas</h2>
      <p className="mt-2 text-slate-300">Nenhuma organização disponível nesta sessão. A integração com o provedor de identidade e a API ainda precisa ser habilitada em homologação.</p>
    </section>;
  }
  return <section aria-label="Organizações disponíveis" className="rounded-2xl border border-white/15 p-6">
    <label htmlFor="evolve-organization" className="block text-lg font-semibold">Selecionar organização</label>
    <p className="mt-2 text-sm text-slate-300">A seleção não concede acesso. Cada consulta posterior deverá ser autorizada novamente pelo servidor.</p>
    <select id="evolve-organization" value={selectedId} onChange={event => setSelectedId(event.target.value)}
      className="mt-4 w-full rounded-lg border border-white/20 bg-slate-900 p-3 text-white">
      <option value="">Escolha uma organização</option>
      {organizations.map(organization =>
        <option key={organization.id} value={organization.id}>{organization.name}</option>)}
    </select>
    {selectedId && <p className="mt-3 text-sm text-teal-200" role="status">Organização selecionada. O acesso operacional permanece indisponível até a validação da API.</p>}
  </section>;
}
