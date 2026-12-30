"""Uso real do mapa no Edge, com a CSP de produção. Precisa de internet (mapa e fontes vêm de fora).

    uv run --with playwright python testes/navegador.py
    uv run --with playwright python testes/navegador.py Mapa.test_backup_vai_e_volta
"""
import base64, http.server, json, pathlib, struct, sys, tempfile, threading, time, unittest, zlib
from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding="utf-8")
RAIZ = pathlib.Path(__file__).resolve().parent.parent
CSP = next(h["value"] for h in json.loads((RAIZ / "vercel.json").read_text(encoding="utf-8"))["headers"][0]["headers"]
           if h["key"] == "Content-Security-Policy")


def png(lado, cor):
    """PNG liso, para cada foto do teste ser diferente e reconhecível."""
    def parte(tipo, dados):
        return struct.pack(">I", len(dados)) + tipo + dados + struct.pack(">I", zlib.crc32(tipo + dados))
    linhas = b"".join(b"\0" + bytes(cor) * lado for _ in range(lado))
    return b"\x89PNG\r\n\x1a\n" + parte(b"IHDR", struct.pack(">IIBBBBB", lado, lado, 8, 2, 0, 0, 0)) + parte(b"IDAT", zlib.compress(linhas)) + parte(b"IEND", b"")


def data_url(foto):
    return "data:image/png;base64," + base64.b64encode(foto).decode()


FOTO_CASA, FOTO_PREDIO = png(2, (255, 0, 0)), png(3, (0, 0, 255))
BANCO = """(async () => {
  const [condos, imoveis] = await dbGetAll();
  const foto = async (b) => Array.from(new Uint8Array(await b.arrayBuffer())).join();
  const limpo = async (r) => ({ ...r, photos: await Promise.all(r.photos.map(foto)) });
  return { condos: await Promise.all(condos.map(limpo)), imoveis: await Promise.all(imoveis.map(limpo)) };
})()"""


class Servidor(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=str(RAIZ / "mapa-imoveis"), **k)

    def end_headers(self):
        self.send_header("Content-Security-Policy", CSP)
        super().end_headers()

    def log_message(self, *a):
        pass


def espera(pagina, condicao):
    """wait_for_function do Playwright usa eval, que a CSP de produção bloqueia."""
    fim = time.time() + 8
    while not pagina.evaluate(condicao):
        if time.time() > fim:
            raise AssertionError(f"não aconteceu em 8 s: {condicao}")
        pagina.wait_for_timeout(50)


def imovel(id_, **k):
    return {"id": id_, "label": f"Casa {id_}", "status": "disponivel", "dealType": "venda", "unitType": "casa", "salePrice": 500000, "rentPrice": 0,
            "rooms": 3, "address": {"street": "Rua A", "number": "1", "neighborhood": "Centro", "city": "Florianópolis"},
            "coordinates": [-27.6, -48.5], "photos": [], "createdAt": 1, "updatedAt": 1, **k}


class Mapa(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.servidor = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Servidor)
        threading.Thread(target=cls.servidor.serve_forever, daemon=True).start()
        cls.url = f"http://127.0.0.1:{cls.servidor.server_port}/"
        cls.pw = sync_playwright().start()
        cls.edge = cls.pw.chromium.launch(channel="msedge")

    @classmethod
    def tearDownClass(cls):
        cls.edge.close()
        cls.pw.stop()
        cls.servidor.shutdown()

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.erros = []
        self.pagina = self.abre()

    def tearDown(self):
        self.pagina.context.close()
        self.tmp.cleanup()
        self.assertEqual(self.erros, [], "erro no console")

    def abre(self, caminho="", largura=1366, altura=850):
        p = self.edge.new_context(viewport={"width": largura, "height": altura}, accept_downloads=True).new_page()
        p.set_default_timeout(8000)
        p.on("pageerror", lambda e: self.erros.append(str(e)[:200]))
        # só o que é do app: queda de um servidor de mapa não é defeito daqui
        p.on("console", lambda m: self.erros.append(f"{largura}px: {m.text[:200]}") if m.type in ("error", "assert") and "Failed to load resource" not in m.text else None)
        p.on("response", lambda r: self.erros.append(f"{r.status} {r.url}") if r.status >= 400 and r.url.startswith(self.url) and "favicon" not in r.url else None)
        p.goto(self.url + caminho)
        if not caminho:
            espera(p, "appState.loaded === true")
        return p

    def arquivo(self, dados):
        f = pathlib.Path(self.tmp.name) / "entrada.json"
        f.write_text(json.dumps(dados), encoding="utf-8")
        return f

    def importa(self, dados):
        """Importa e devolve o texto mostrado antes de confirmar."""
        self.pagina.locator("#importFileInput").set_input_files(self.arquivo(dados))
        botao = self.pagina.get_by_role("button", name="Importar", exact=True).last
        aviso = self.pagina.locator("dialog[open], [role=dialog]:visible, [role=alertdialog]:visible").last
        aviso.get_by_text("Registros com o mesmo código").wait_for()
        t = aviso.inner_text()
        botao.click()
        self.pagina.get_by_text("Importação concluída").last.wait_for()
        return t

    def abre_cadastro(self):
        """Preenche as etapas do cadastro e para na última, a das fotos."""
        p = self.pagina
        p.locator("#btnAddProperty").click()
        livre = p.evaluate("""() => {
          const q = document.querySelector('.leaflet-container').getBoundingClientRect();
          for (let y = .4; y < .9; y += .05) for (let x = .3; x < .8; x += .05) {
            const X = q.x + q.width * x, Y = q.y + q.height * y, e = document.elementFromPoint(X, Y);
            if (e?.closest('.leaflet-container') && !e.closest('button, a, .leaflet-marker-icon, .leaflet-control')) return [X, Y];
          }
        }""")
        p.mouse.click(*livre)
        espera(p, "document.getElementById('propertyForm').classList.contains('open')")
        p.locator("#f_street").fill("Rua A")  # não depender da resposta do serviço de endereço
        for campo, valor in (("#f_label", "Casa Teste"), ("#f_salePrice", "450000")):
            p.locator("#btnStepNext").click()
            p.locator(campo).fill(valor)
        p.locator("#btnStepNext").click()

    def test_abre_sem_erro_no_computador_e_no_celular(self):
        for largura, altura in ((1366, 850), (390, 780)):
            for tela, essencial in (("", ".leaflet-container"), ("financiamento.html", '[data-field="VI"]')):
                with self.subTest(tela=tela or "mapa", largura=largura):
                    p = self.abre(tela, largura, altura)
                    caixa = p.locator(essencial).first.bounding_box()
                    self.assertTrue(caixa and caixa["width"] > 100 and caixa["height"] > 20, f"{essencial} não aparece: {caixa}")
                    self.assertTrue(0 <= caixa["x"] and caixa["x"] + caixa["width"] <= largura + 1, f"{essencial} fora da tela: {caixa}")
                    self.assertLessEqual(p.evaluate("document.documentElement.scrollWidth - innerWidth"), 0, "rola de lado")
                    p.context.close()

    def test_cadastro_com_fotos_espera_o_processamento_e_sobrevive_ao_recarregar(self):
        p = self.pagina
        self.abre_cadastro()
        # segura a primeira foto no meio do processamento, sem depender da velocidade da máquina
        p.evaluate("""() => {
          const original = resizeImageToBlob;
          const espera = new Promise((r) => { window.soltarFotos = r; });
          resizeImageToBlob = async (...a) => { await espera; return original(...a); };
        }""")
        fotos = [{"name": f"{n}.png", "mimeType": "image/png", "buffer": png(20 + n, (n * 60, 0, 0))} for n in (1, 2, 3)]
        p.locator("#f_photos").set_input_files(fotos)
        p.locator("#btnSaveForm").click()
        p.get_by_text("Aguarde o processamento das fotos").first.wait_for()
        self.assertEqual(p.evaluate(BANCO)["imoveis"], [], "salvou com foto pela metade")
        p.evaluate("window.soltarFotos()")
        espera(p, "document.querySelectorAll('#photoThumbs img').length === 3")
        espera(p, "pendingPhotos === 0")
        p.locator("#btnSaveForm").click()
        espera(p, "!document.getElementById('propertyForm').classList.contains('open')")
        p.reload()
        espera(p, "appState.loaded === true")
        [salvo] = p.evaluate(BANCO)["imoveis"]
        self.assertEqual((salvo["label"], salvo["address"]["street"], salvo["salePrice"]), ("Casa Teste", "Rua A", 450000))
        self.assertEqual((len(salvo["photos"]), len(set(salvo["photos"]))), (3, 3), "fotos perdidas ou repetidas")
        p.locator("#tabList").click()
        p.get_by_text("Casa Teste").locator("visible=true").first.wait_for()

    def test_excluir_pelo_botao_e_desfazer_devolve_o_mesmo_imovel(self):
        self.importa({"version": 2, "properties": [imovel("a1", photos=[data_url(FOTO_CASA)])], "condos": []})
        p, antes = self.pagina, self.pagina.evaluate(BANCO)
        p.goto(self.url + "#/imovel/a1")
        p.get_by_role("button", name="Excluir imóvel").click()
        espera(p, "appState.properties.length === 0")
        self.assertEqual(p.evaluate(BANCO)["imoveis"], [])
        p.get_by_role("button", name="Desfazer").last.click()
        espera(p, "appState.properties.length === 1")
        self.assertEqual(p.evaluate(BANCO), antes)

    def test_backup_vai_e_volta(self):
        condo = {"id": "c1", "name": "Ed. Um", "address": imovel("x")["address"], "coordinates": [-27.6, -48.5],
                 "photos": [data_url(FOTO_PREDIO)], "monthlyFee": 450}
        casa = imovel("a1", photos=[data_url(FOTO_CASA)], condoId="c1")
        aluguel = imovel("a2", dealType="aluguel", salePrice=0, rentPrice=2500)
        self.importa({"version": 2, "condos": [condo], "properties": [casa, aluguel]})
        antes = self.pagina.evaluate(BANCO)
        # confere contra o que entrou: comparar só ida com volta esconderia uma perda igual nas duas
        em_bytes = lambda foto: ",".join(map(str, foto))
        for entrou, salvo, fotos in ((casa, antes["imoveis"][0], [em_bytes(FOTO_CASA)]), (aluguel, antes["imoveis"][1], []), (condo, antes["condos"][0], [em_bytes(FOTO_PREDIO)])):
            endereco = {k: v for k, v in salvo["address"].items() if k in entrou["address"]}
            self.assertEqual({**{k: salvo[k] for k in entrou}, "address": endereco}, {**entrou, "photos": fotos})
        self.pagina.locator("#btnUserMenu").click()
        with self.pagina.expect_download() as d:
            self.pagina.locator("#btnExport").click()
        backup = json.loads(pathlib.Path(d.value.path()).read_text(encoding="utf-8"))
        self.pagina.context.close()
        self.pagina = self.abre()
        self.assertEqual(self.pagina.evaluate(BANCO)["imoveis"], [])
        self.importa(backup)
        self.assertEqual(self.pagina.evaluate(BANCO), antes)

    def test_backup_com_item_ruim_avisa_e_traz_o_resto(self):
        veneno = "<img src=x onerror=\"window.invadiu=1\">"
        aviso = self.importa({"version": 2, "condos": [], "properties": [
            imovel("b1", label=veneno), None, imovel("b1"), imovel("b2", photos=["lixo"])]})
        self.assertIn("2 registros", aviso)
        self.assertIn("1 foto", aviso)
        self.assertEqual([i["id"] for i in self.pagina.evaluate(BANCO)["imoveis"]], ["b1", "b2"])
        self.pagina.locator("#tabList").click()
        self.pagina.get_by_text(veneno).locator("visible=true").first.wait_for()
        self.assertIsNone(self.pagina.evaluate("window.invadiu ?? null"))

    def test_proposta_aberta_no_mapa_calcula_e_acusa_diferenca(self):
        self.pagina.locator("#tabFinancing").click()
        p = self.pagina.frame_locator("#financingFrame")
        for secao in ("Ato & Risco", "Parcelamento dentro da obra"):
            p.locator("summary", has_text=secao).click()
        for campo, valor in (("VI", "300.000"), ("financiamento", "240.000,00"), ("ato", "10000"), ("parcelas_obra", "40")):
            p.locator(f'[data-field="{campo}"]').fill(valor)
            p.locator(f'[data-field="{campo}"]').blur()
        saida = lambda nome: p.locator(f'[data-out="{nome}"]').first.inner_text().replace("\u00a0", " ")
        self.assertEqual(p.locator('[data-field="VI"]').input_value(), "300.000,00")
        self.assertEqual((saida("parcela_mensal_obra"), saida("total_pago")), ("R$ 1.250,00", "R$ 300.000,00"))
        p.get_by_text("Fecha exatamente com o valor do imóvel.").first.wait_for()
        p.locator('[data-field="ato"]').fill("70.000")
        p.locator('[data-field="ato"]').blur()
        self.assertEqual(saida("checksum_note"), "Diferença de R$ 10.000,00: revisar.")


if __name__ == "__main__":
    unittest.main(verbosity=2)
