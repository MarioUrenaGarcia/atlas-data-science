---
id: modelo-de-correccion-de-errores-vectorial-vecm
titulo: Modelo de corrección de errores vectorial (VECM)
titulo_en: Vector error correction model (VECM)
alias:
  - VECM
  - modelo de corrección de errores
  - ECM
modulo: 11
submodulo: '11.4'
orden: 9
nivel: avanzado
prerrequisitos:
  - cointegracion
  - vectores-autorregresivos-var
etiquetas:
  - cointegración
  - equilibrio
  - velocidad de ajuste
  - multivariado
resumen: >
  Un VECM modela los cambios de series cointegradas como reacción a la desviación del equilibrio de largo plazo más la
  dinámica de corto plazo. Los coeficientes de ajuste dicen qué tan rápido cada serie corrige el desequilibrio.
formula: '\Delta\mathbf{y}_t = \boldsymbol\alpha\boldsymbol\beta^\top\mathbf{y}_{t-1} + \sum_{j=1}^{p-1}\boldsymbol\Gamma_j\Delta\mathbf{y}_{t-j} + \boldsymbol\varepsilon_t'
visualizacion:
  componente: ARMAGenerator
  parametros:
    modo: vecm
referencias:
  - clave: shumway-stoffer
publicado: true
---

## Intuición

Si el precio del maíz en Guadalajara queda muy por encima del de Monterrey, algo tiene que ajustarse: comerciantes llevan maíz hacia Guadalajara y su precio baja, o la demanda sube en Monterrey y su precio sube. El **modelo de corrección de errores** escribe eso directamente: el cambio de cada precio este mes depende de cuánto se desviaron del equilibrio el mes pasado, con un coeficiente de ajuste, más los vaivenes de corto plazo.

Los coeficientes de ajuste son la parte más informativa. Si el de Guadalajara es $-0.3$ y el de Monterrey es casi cero, el precio de Guadalajara hace todo el trabajo de corregir el desequilibrio, a razón de 30 % por mes, mientras que Monterrey marca el paso. Un VAR en diferencias perdería esa información; un VAR en niveles la tiene, pero escondida. El VECM la hace explícita.

## Definición

:::definicion[VECM]
Para $k$ series $I(1)$ con $r$ relaciones de cointegración,

$$
\Delta\mathbf{y}_t = \boldsymbol\alpha\boldsymbol\beta^\top\mathbf{y}_{t-1} + \sum_{j=1}^{p-1}\boldsymbol\Gamma_j\Delta\mathbf{y}_{t-j} + \boldsymbol\varepsilon_t,
$$

donde $\boldsymbol\beta$ ($k \times r$) contiene los vectores de cointegración, de modo que $\boldsymbol\beta^\top\mathbf{y}_{t-1}$ son las desviaciones del equilibrio, y $\boldsymbol\alpha$ ($k \times r$) los coeficientes de ajuste. Es una reparametrización de un VAR(p) en niveles con $\boldsymbol\Pi = \boldsymbol\alpha\boldsymbol\beta^\top$ de rango $r$.
:::

:::nota[Qué significa cada símbolo]
- $\Delta\mathbf{y}_t$: vector de cambios; $\mathbf{y}_{t-1}$: niveles rezagados.
- $\boldsymbol\beta$: vectores de cointegración; $\boldsymbol\alpha$: velocidades de ajuste.
- $\boldsymbol\Gamma_j$: matrices de dinámica de corto plazo; $p$: orden del VAR en niveles.
- $\boldsymbol\varepsilon_t$: innovaciones; $r$: rango de cointegración; $k$: número de series.
:::

## Cómo usar la visualización

Dos precios por tonelada, en Guadalajara y en Monterrey, siguen un VECM con equilibrio en una diferencia de 200 pesos; los controles fijan los coeficientes de ajuste $\alpha_1$ y $\alpha_2$, y un interruptor agrega choques aleatorios cada mes. Sin punto de partida, los precios empiezan en equilibrio y en el mes 6 un choque de 200 pesos sube el de Guadalajara. Al reproducir, los meses avanzan de uno en uno; el encabezado calcula cuánto corrige cada precio y el panel inferior dibuja la desviación del equilibrio.

Experimentos sugeridos: poner en cero el ajuste de Monterrey y ver que solo Guadalajara corrige; hacer ambos ajustes pequeños y observar desviaciones largas; quitar los choques aleatorios para ver la corrección exacta.

## Ejemplo

VECM con $\boldsymbol\beta^\top = (1, -1)$, $\boldsymbol\alpha = (-0.3, 0.1)^\top$, sin términos de corto plazo. El mes pasado: Guadalajara 5400 y Monterrey 5000 pesos por tonelada, con equilibrio en una diferencia de 200.

1. Desviación respecto al equilibrio: $(5400 - 5000) - 200 = 200$.
2. Cambio esperado en Guadalajara: $-0.3 \times 200 = -60$; en Monterrey: $0.1 \times 200 = +20$.
3. Nueva diferencia esperada: $(5340 - 5020) - 200 = 120$: el desequilibrio se redujo 40 %.

:::figura[El ejemplo sin choques aleatorios: de 5400 y 5000 los precios pasan a 5340 y 5020, y la desviación baja de 200 a 120, después a 72, y así un 40 % menos cada mes.]{componente="ARMAGenerator"}
```yaml
modo: vecm
alfa1: -0.3
alfa2: 0.1
inicio: [5400, 5000]
ruido: false
```
:::

## Propiedades

- **Representación de Granger.** Series cointegradas siempre admiten esta forma.
- **Identificación de $\boldsymbol\beta$.** Solo el espacio que generan sus columnas está determinado; se normaliza.
- **Exogeneidad débil.** Una serie con coeficiente de ajuste cero no reacciona al desequilibrio.

:::figura[Con α₂ = 0 el precio de Monterrey no reacciona al desequilibrio: es débilmente exógeno y toda la corrección la hace Guadalajara.]{componente="ARMAGenerator"}
```yaml
modo: vecm
alfa1: -0.3
alfa2: 0
inicio: [5400, 5000]
ruido: false
```
:::

## Errores comunes

- **Ajustar un VAR en diferencias a series cointegradas.** Omite el término de corrección y empeora los pronósticos de mediano plazo.
- **Usar un rango equivocado.** Con $r$ mal elegido, el modelo impone o ignora relaciones.
- **Interpretar $\boldsymbol\alpha$ sin normalizar $\boldsymbol\beta$.** Su escala depende de la normalización.

## Conexiones

Reparametriza los [[vectores-autorregresivos-var]] cuando hay [[cointegracion]], con rango estimado por la [[prueba-de-johansen]] o el [[metodo-de-engle-granger]] para el caso de dos series.

## Formulario

:::formula[VECM]
$$
\Delta\mathbf{y}_t = \boldsymbol\alpha\boldsymbol\beta^\top\mathbf{y}_{t-1} + \sum_{j=1}^{p-1}\boldsymbol\Gamma_j\Delta\mathbf{y}_{t-j} + \boldsymbol\varepsilon_t
$$

- $\boldsymbol\beta^\top\mathbf{y}_{t-1}$: desviaciones del equilibrio; $\boldsymbol\alpha$: velocidades de ajuste.
:::

:::formula[Relación con el VAR en niveles]
$$
\boldsymbol\Pi = \boldsymbol\alpha\boldsymbol\beta^\top = -\left(\mathbf{I} - \mathbf{A}_1 - \cdots - \mathbf{A}_p\right)
$$

- $\mathbf{A}_j$: matrices del VAR en niveles; $\mathbf{I}$: identidad.
:::
