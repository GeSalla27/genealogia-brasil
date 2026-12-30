#!/usr/bin/env python3
"""Testes da aba Curiosidades no monta.py. Só usa o que já vem no Python.

  python3 teste_curiosidades.py
"""
import json, pathlib, re, sys, tempfile, unittest

AQUI = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))
sys.dont_write_bytecode = True
import monta  # noqa: E402

EXEMPLO = AQUI.parent.parent / 'exemplo' / 'arvore'
CASO = {'slug': 'chapeu', 'ano': 1888, 'titulo': 'O chapéu de Bento', 'sinal': 'relato', 'texto': ['Conta-se que Bento perdeu o chapéu no baile. Quem achou foi Clara.', 'O nome dele está no [[batismo|batismo]].'],
        'pergunta': 'Clara lembra a cor do chapéu?', 'fonte': 'Contado por Clara. Ver o [[batismo|papel]].', 'imagem': 'batismo', 'quem': [2, {'irmao_de': 2, 'nome': 'Ivo Sabiá'}]}


def dados_de(pagina):
    return json.loads(re.search(r'<script type="application/json" id="dados">(.*?)</script>', pagina, re.S)[1])


class Curiosidades(unittest.TestCase):
    def faz(self, casos, sem_vivos=False, irmaos=()):
        with tempfile.TemporaryDirectory() as t:
            p = pathlib.Path(t)
            (p / 'fotos').mkdir()
            pessoas = [{'pos': 1, 'nome': 'Clara Sabiá', 'sexo': 'F', 'vivo': True},
                       {'pos': 2, 'nome': 'Bento Sabiá', 'sexo': 'M', 'morte': {'texto': '1950', 'ano': 1950}, 'nivel': 'provado',
                        'irmaos': [{'nome': 'Ivo Sabiá', 'anos': '1890 a 1940', 'nivel': 'provado'}, {'nome': 'Rute Sabiá', 'vivo': True}, *irmaos]}]
            docs = [{'slug': 'jornal-clara-sabia', 'titulo': 'Jornal', 'tipo': 'jornal', 'papeis': [{'pos': 2, 'papel': 'o citado'}]},
                    {'slug': 'batismo', 'titulo': 'Batismo', 'tipo': 'batismo', 'papeis': [{'pos': 2, 'papel': 'a criança'}]},
                    {'slug': 'nascimento-clara', 'titulo': 'Nascimento', 'tipo': 'nascimento', 'papeis': [{'pos': 1, 'papel': 'a registrada'}]}]
            for nome, d in (('pessoas', pessoas), ('documentos', docs), ('curiosidades', casos)):
                if d is not None:
                    (p / f'{nome}.json').write_text(json.dumps({nome: d}, ensure_ascii=False), 'utf-8')
            pagina, avisos, conta = monta.monta(p, p / 'fotos', sem_vivos, hoje=2026)
            return dados_de(pagina), avisos, conta

    def test_caso_certo_entra_sem_aviso(self):
        d, avisos, conta = self.faz([CASO])
        self.assertEqual((conta['curiosidades'], [a for a in avisos if 'curiosidade' in a]), (1, []))
        c = d['curiosidades'][0]
        self.assertEqual((c['ano'], c['sinal'], c['imagem'], c['quem']), ('1888', 'relato', 'batismo', [2, {'irmao_de': 2, 'i': 0}]))

    def test_sem_o_arquivo_a_lista_fica_vazia(self):
        d, _, conta = self.faz(None)
        self.assertEqual((d['curiosidades'], conta['curiosidades']), ([], 0))

    def test_sem_fonte_sem_sinal_ou_repetido_nao_entra(self):
        for ruim in ({'fonte': ''}, {'sinal': 'certeza'}, {'sinal': None}, {'texto': []}, {'titulo': ''}, {'slug': ''}):
            with self.subTest(ruim=ruim):
                d, avisos, _ = self.faz([{**CASO, **ruim}])
                self.assertEqual(d['curiosidades'], [])
                self.assertTrue(any('pulada' in a for a in avisos))
        self.assertEqual(len(self.faz([CASO, CASO])[0]['curiosidades']), 1)

    def test_avisa_papel_e_pessoa_que_nao_existem(self):
        d, avisos, _ = self.faz([{**CASO, 'imagem': 'some', 'fonte': 'O [[sumiu|papel]].', 'quem': [2, 77, {'irmao_de': 2, 'nome': 'Ninguém'}, {'nome': 'Ivo Sabiá'}]}])
        self.assertEqual((d['curiosidades'][0]['quem'], d['curiosidades'][0]['imagem']), ([2], None))
        self.assertEqual(len([a for a in avisos if 'não existe' in a]), 5)

    def test_campo_fora_do_formato_nao_derruba(self):
        d, avisos, _ = self.faz(['solto', {**CASO, 'texto': 'Uma frase só.', 'quem': 2, 'pergunta': None, 'ano': None},
                                 {**CASO, 'slug': 'b', 'imagem': ['batismo'], 'quem': [{'irmao_de': [2], 'nome': 'Ivo Sabiá'}, [2], None, 'Bento']}])
        c, b = d['curiosidades']
        self.assertEqual((b['imagem'], b['quem'], len([a for a in avisos if a.startswith('curiosidade b')])), (None, [], 5))
        self.assertEqual((c['texto'], c['quem'], c['pergunta'], c['ano']), (['Uma frase só.'], [2], '', ''))

    def test_sem_vivos_nao_vaza_nome_e_guarda_as_ligacoes(self):
        ruim = {**CASO, 'slug': 'clara-e-rute', 'fonte': 'O [[nascimento-clara|registro]] dela.', 'imagem': 'nascimento-clara', 'quem': [1, {'irmao_de': 2, 'nome': 'Rute Sabiá'}]}
        d, _, _ = self.faz([CASO, ruim], sem_vivos=True)
        a, b = d['curiosidades']
        texto, slugs = json.dumps(d, ensure_ascii=False).lower(), {x['slug'] for x in d['documentos']}
        for nome in ('clara', 'rute'):
            self.assertNotIn(nome, texto)
        self.assertIn(a['imagem'], slugs)
        self.assertTrue({k for k, _ in monta.LINK_PAPEL.findall(' '.join(a['texto']) + a['fonte'])} <= slugs)
        self.assertEqual((a['quem'], b['quem'], b['imagem'], b['fonte']), ([2, {'irmao_de': 2, 'i': 0}], [1, {'irmao_de': 2, 'i': 1}], None, 'O registro dela.'))

    def test_sem_vivos_o_endereco_do_papel_pode_ter_nome_de_gente_viva(self):
        d, _, _ = self.faz([{**CASO, 'texto': ['Saiu no [[jornal-clara-sabia|jornal]].']}], sem_vivos=True)
        self.assertEqual(d['curiosidades'][0]['texto'], ['Saiu no [[papel-1|jornal]].'])

    def test_sem_vivos_avisa_o_primeiro_nome_que_tambem_e_de_um_falecido(self):
        _, avisos, _ = self.faz([CASO, {**CASO, 'slug': 'b', 'texto': 'Clara Imbuia achou o chapéu.', 'pergunta': '', 'fonte': 'O batismo.'}], sem_vivos=True, irmaos=[{'nome': 'Clara Imbuia', 'anos': '1880 a 1930'}])
        self.assertEqual([a.split(':')[0] for a in avisos if a.startswith('curiosidade') and 'sem sobrenome' in a], ['curiosidade chapeu'])

    def test_do_irmao_so_vai_o_lugar_dele_na_lista(self):
        d, _, _ = self.faz([{**CASO, 'quem': [{'irmao_de': 2, 'nome': 'Rute Sabiá', 'nota': 'Mora perto da praça.'}]}])
        self.assertEqual(d['curiosidades'][0]['quem'], [{'irmao_de': 2, 'i': 1}])

    def test_irmao_vivo_e_achado_pelos_anos_e_os_anos_nao_vao_no_arquivo(self):
        for sem_vivos in (False, True):
            d, avisos, _ = self.faz([{**CASO, 'quem': [{'irmao_de': 2, 'nome': 'Rute Sabiá', 'anos': 'nasceu em 1961'}]}], sem_vivos, irmaos=[{'nome': 'Rute Sabiá', 'anos': 'nasceu em 1961', 'vivo': True}])
            self.assertEqual((d['curiosidades'][0]['quem'], [a for a in avisos if 'curiosidade' in a and 'irmãos' in a], '1961' in json.dumps(d)), ([{'irmao_de': 2, 'i': 2}], [], False))

    def test_dois_irmaos_com_o_mesmo_nome(self):
        outro = [{'nome': 'Ivo Sabiá', 'anos': '1888, morreu bebê', 'nivel': 'provado'}]
        d, avisos, _ = self.faz([CASO, {**CASO, 'slug': 'b', 'quem': [{'irmao_de': 2, 'nome': 'Ivo Sabiá', 'anos': '1888, morreu bebê'}]}], irmaos=outro)
        self.assertEqual([c['quem'] for c in d['curiosidades']], [[2], [{'irmao_de': 2, 'i': 2}]])
        self.assertEqual(len([a for a in avisos if 'há 2 irmãos com o nome Ivo Sabiá' in a]), 1)

    def test_o_exemplo_entra_inteiro(self):
        casos = json.loads((EXEMPLO / 'dados' / 'curiosidades.json').read_text('utf-8'))['curiosidades']
        for sem in (False, True):
            _, avisos, conta = monta.monta(EXEMPLO / 'dados', EXEMPLO / 'fotos', sem, hoje=2026)
            self.assertEqual((conta['curiosidades'], [a for a in avisos if 'curiosidade' in a]), (len(casos), []))


if __name__ == '__main__':
    unittest.main()
