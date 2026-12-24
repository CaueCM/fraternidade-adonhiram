"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { saveMember } from "@/app/admin/membros/actions";
import { ENTITIES, RELATIONS, ROLE_LABELS, type EntityId, type Role } from "@/lib/entities";
import type { FamilyMember, Member } from "@/lib/db/schema";

type Fam = Pick<FamilyMember, "name" | "relation" | "phone" | "birthday">;

export function MemberForm({
  member,
  family,
  entities,
  roles,
  isSelf,
}: {
  member?: Member;
  family: Fam[];
  entities: EntityId[];
  roles: Role[];
  isSelf: boolean;
}) {
  const [state, action, pending] = useActionState(saveMember, undefined);
  const [entity, setEntity] = useState<EntityId>(member?.entity ?? entities[0]);
  const [rows, setRows] = useState<Fam[]>(
    family.length ? family : [{ name: "", relation: "Esposa", phone: "", birthday: "" }],
  );
  const levels = ENTITIES[entity].levels;

  return (
    <form action={action} className="form">
      {member && <input type="hidden" name="id" value={member.id} />}
      {state?.error && (
        <div className="flash err" role="alert">
          {state.error}
        </div>
      )}

      <fieldset className="form">
        <legend>Dados do membro</legend>
        <div className="two">
          <div className="field">
            <label htmlFor="name">Nome completo</label>
            <input id="name" name="name" type="text" required defaultValue={member?.name} />
          </div>
          <div className="field">
            <label htmlFor="email">E-mail do Google (Gmail)</label>
            <input id="email" name="email" type="email" required defaultValue={member?.email} />
            <span className="hint">É com esta conta que ele vai entrar no portal.</span>
          </div>
        </div>
        <div className="two">
          <div className="field">
            <label htmlFor="entity">Entidade</label>
            <select
              id="entity"
              name="entity"
              value={entity}
              disabled={isSelf}
              onChange={(e) => setEntity(e.target.value as EntityId)}
            >
              {entities.map((e) => (
                <option key={e} value={e}>
                  {ENTITIES[e].name}
                </option>
              ))}
            </select>
            {isSelf && <input type="hidden" name="entity" value={entity} />}
          </div>
          <div className="field">
            <label htmlFor="level">{entity === "adonhiram" ? "Grau" : "Nível"}</label>
            <select id="level" name="level" key={entity} defaultValue={member?.entity === entity ? member.level : levels[0].value}>
              {levels.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="two">
          <div className="field">
            <label htmlFor="role">Perfil no portal</label>
            <select id="role" name="role" defaultValue={member?.role ?? "membro"} disabled={isSelf}>
              {roles.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
            {isSelf && <input type="hidden" name="role" value={member?.role} />}
            <span className="hint">Autor publica para revisão; Admin cadastra membros e publica na entidade.</span>
          </div>
          <div className="field">
            <label htmlFor="status">Status</label>
            <select id="status" name="status" defaultValue={member?.status ?? "ativo"} disabled={isSelf}>
              <option value="ativo">Ativo</option>
              <option value="inativo">Inativo (perde o acesso, os posts continuam)</option>
            </select>
            {isSelf && <input type="hidden" name="status" value="ativo" />}
          </div>
        </div>
        <div className="two">
          <div className="field">
            <label htmlFor="cargo">Cargo atual</label>
            <input id="cargo" name="cargo" type="text" defaultValue={member?.cargo ?? ""} />
          </div>
          <div className="field">
            <label htmlFor="cim">CIM</label>
            <input id="cim" name="cim" type="text" defaultValue={member?.cim ?? ""} />
          </div>
        </div>
        <div className="two">
          <div className="field">
            <label htmlFor="phone">Telefone</label>
            <input id="phone" name="phone" type="tel" defaultValue={member?.phone ?? ""} />
          </div>
          <div className="field">
            <label htmlFor="birthday">Aniversário</label>
            <input id="birthday" name="birthday" type="date" defaultValue={member?.birthday ?? ""} />
          </div>
        </div>
      </fieldset>

      <fieldset className="form">
        <legend>Família</legend>
        <span className="help">Esposa (cunhada), filhos e outros familiares, para contato e aniversários.</span>
        {rows.map((r, i) => (
          <div className="family-row" key={i}>
            <div className="field">
              <label htmlFor={`f${i}n`}>Nome</label>
              <input id={`f${i}n`} name={`family.${i}.name`} type="text" defaultValue={r.name} />
            </div>
            <div className="field">
              <label htmlFor={`f${i}r`}>Parentesco</label>
              <select id={`f${i}r`} name={`family.${i}.relation`} defaultValue={r.relation}>
                {RELATIONS.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor={`f${i}p`}>Telefone</label>
              <input id={`f${i}p`} name={`family.${i}.phone`} type="tel" defaultValue={r.phone ?? ""} />
            </div>
            <div className="field">
              <label htmlFor={`f${i}b`}>Aniversário</label>
              <input id={`f${i}b`} name={`family.${i}.birthday`} type="date" defaultValue={r.birthday ?? ""} />
            </div>
          </div>
        ))}
        {rows.length < 20 && (
          <button
            type="button"
            className="btn sec sm"
            style={{ justifySelf: "start" }}
            onClick={() => setRows([...rows, { name: "", relation: "Filho(a)", phone: "", birthday: "" }])}
          >
            + Adicionar familiar
          </button>
        )}
        <span className="help">Para remover um familiar, apague o nome e salve.</span>
      </fieldset>

      <div className="row-actions">
        <button className="btn pri" type="submit" disabled={pending}>
          {pending ? "Salvando…" : member ? "Salvar alterações" : "Cadastrar membro"}
        </button>
        <Link className="btn sec" href="/admin/membros">
          Cancelar
        </Link>
      </div>
    </form>
  );
}
