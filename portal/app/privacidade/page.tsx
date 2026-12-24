import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Política de privacidade — Fraternidade Adonhiram" };

const CONTATO = "fraternidadeadonhiram@gmail.com";

export default function PrivacidadePage() {
  return (
    <div className="wrap">
      <div className="article">
        <article className="prose">
          <h1 className="serif">Política de privacidade</h1>
          <p className="muted">Última atualização: 24 de dezembro de 2026.</p>

          <p>
            Este portal pertence à A.R.L.S. Fraternidade Adonhiram nº 2503, de Praia Grande (SP), e é usado também pela Fraternidade
            Feminina Cruzeiro do Sul e pela Associação Beneficente Estrada de Damasco. Esta página explica quais dados pessoais o
            portal guarda, para quê e quais são os seus direitos, conforme a Lei Geral de Proteção de Dados (Lei nº 13.709/2018).
          </p>

          <h2>Quem pode entrar</h2>
          <p>
            O login é feito com uma conta Google, mas só entra quem foi cadastrado antes por um administrador da sua entidade. Qualquer
            outra conta Google é recusada, e nenhum dado dela é guardado.
          </p>

          <h2>Dados que recebemos do Google</h2>
          <p>
            Ao entrar, o Google nos informa o seu <strong>nome</strong>, <strong>e-mail</strong> e a <strong>foto do perfil</strong>.
            Usamos o e-mail apenas para conferir se você está cadastrado. Não temos acesso à sua senha, ao Gmail, aos seus arquivos nem
            a nenhum outro serviço Google.
          </p>

          <h2>Dados do cadastro de membros</h2>
          <p>
            Os administradores cadastram nome, e-mail, entidade, grau ou nível, cargo, número de CIM, telefone, data de aniversário e,
            se o membro quiser, nome, parentesco, telefone e aniversário de familiares. O portal registra também a data do último
            acesso.
          </p>
          <p>
            Esses dados servem só para controlar o acesso aos conteúdos de cada grau e para a organização interna das entidades. Eles
            são vistos apenas pelos administradores da entidade do membro. Não são públicos, não são vendidos nem compartilhados com
            terceiros.
          </p>

          <h2>Posts, imagens e arquivos</h2>
          <p>
            Textos, imagens e arquivos publicados no blog ficam visíveis para o público que o autor escolheu: qualquer visitante ou
            apenas membros de determinado grau. Conteúdos restritos só são entregues a quem tem acesso.
          </p>

          <h2>Onde os dados ficam</h2>
          <p>
            O portal é hospedado na Vercel; o banco de dados fica na Turso e as imagens e arquivos no Vercel Blob, todos em servidores
            na região de São Paulo. O acesso a esses serviços é restrito à administração do portal e os arquivos ficam em armazenamento privado. O portal usa apenas o
            cookie necessário para manter você conectado; não usa cookies de publicidade nem de rastreamento.
          </p>

          <h2>Por quanto tempo</h2>
          <p>
            Os dados ficam guardados enquanto a pessoa for membro. Quem deixa a entidade é marcado como inativo e perde o acesso na
            hora; a pedido, o cadastro é apagado. Posts publicados continuam no blog como parte da história da Loja, salvo pedido de
            remoção.
          </p>

          <h2>Seus direitos</h2>
          <p>
            Você pode pedir para ver, corrigir ou apagar os seus dados e os dos seus familiares, ou retirar o seu consentimento, pelo
            e-mail <a href={`mailto:${CONTATO}`}>{CONTATO}</a>. Respondemos em até 15 dias.
          </p>

          <p>
            <Link className="lnk" href="/">
              ← Voltar ao início
            </Link>
          </p>
        </article>
      </div>
    </div>
  );
}
