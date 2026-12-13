---
id: sensibilidad-al-prior
titulo: Sensibilidad al prior
titulo_en: Prior sensitivity analysis
alias:
  - análisis de sensibilidad bayesiano
  - robustez frente al prior
modulo: 7
submodulo: '7.1'
orden: 19
nivel: intermedio
prerrequisitos:
  - modelo-beta-binomial
relaciones:
  - tipo: relacionado
    id: elicitacion-de-priors
  - tipo: relacionado
    id: priors-debilmente-informativos
etiquetas:
  - elección del prior
  - robustez
  - reporte de resultados
  - tamaño de muestra
resumen: >
  Revisión de cuánto cambian las conclusiones al usar otros priors razonables. Si la posterior apenas
  cambia, el resultado es robusto; si cambia mucho, los datos no bastan para decidir.
formula: '\Delta = \max_{j} \mathbb{E}[\theta \mid x, \pi_j] - \min_{j} \mathbb{E}[\theta \mid x, \pi_j]'
visualizacion:
  componente: PriorLab
  parametros:
    modo: sensibilidad
    exitos: 40
    ensayos: 100
    priors:
      - nombre: escéptico
        a: 2
        b: 8
      - nombre: plano
        a: 1
        b: 1
      - nombre: optimista
        a: 8
        b: 2
      - nombre: Jeffreys
        a: 0.5
        b: 0.5
    contexto: Tasa de conversión de una página de inscripción nueva; 40 de 100 visitantes se inscribieron.
referencias:
  - clave: gelman-bda
  - clave: mcelreath
  - clave: kohavi
publicado: true
---

## Intuición

Un equipo de producto prueba una página de inscripción nueva: de 100 visitantes, 40 se inscriben. Una analista usó un prior escéptico, otra un prior optimista, una tercera un prior plano. Si sus conclusiones son casi iguales, el resultado no depende de quién hizo el análisis; si difieren mucho, lo honesto es decir que los datos todavía no deciden.

El análisis de sensibilidad hace esa comparación a propósito. Se elige un conjunto de priors que una persona razonable podría defender y se calcula la posterior con cada uno. La diferencia entre las conclusiones mide cuánto pesa la elección del prior.

Con pocos datos la diferencia es grande: con 4 inscripciones de 10 visitantes, la media posterior va de 0.30 a 0.60 según el prior. Con 100 visitantes la diferencia baja a 0.054, y con miles sería despreciable.

## Definición

:::definicion[Análisis de sensibilidad al prior]
Dado un conjunto $\Pi = \{\pi_1, \dots, \pi_J\}$ de priors plausibles y una cantidad de interés $g(\theta)$ (media posterior, probabilidad de una hipótesis, decisión), el análisis de sensibilidad calcula $g$ bajo cada posterior $p(\theta \mid x, \pi_j)$ y reporta su rango
$$
\Delta = \max_{j} \mathbb{E}[g(\theta) \mid x, \pi_j] - \min_{j} \mathbb{E}[g(\theta) \mid x, \pi_j].
$$
:::

donde $\pi_j$ es el prior $j$; $J$ es el número de priors comparados; $x$ son los datos; $g(\theta)$ es la cantidad que se reporta. Un $\Delta$ pequeño respecto a la precisión que importa indica una conclusión robusta.

En el modelo beta-binomial con $\pi_j = \operatorname{Beta}(a_j, b_j)$,
$$
\mathbb{E}[p \mid x, \pi_j] = \frac{a_j + x}{a_j + b_j + n},
$$
y la diferencia entre dos priors decrece como $1/n$, donde $x$ son los éxitos y $n$ los ensayos.

## Cómo usar la visualización

Cada color es un prior (discontinuo) con su posterior (continua); las líneas verticales marcan las medias posteriores. Los visitantes llegan poco a poco y la lectura "Diferencia máxima entre medias" es $\Delta$.

Experimentos sugeridos:

1. Detén la animación con unos 10 visitantes y observa que las posteriores están muy separadas.
2. Avanza hasta 100: las cuatro posteriores casi se enciman y $\Delta$ baja a 0.054.
3. Compara con la figura del ejemplo, que se queda en 10 visitantes.

## Ejemplo

Priors: escéptico $\operatorname{Beta}(2, 8)$, plano $\operatorname{Beta}(1, 1)$, optimista $\operatorname{Beta}(8, 2)$ y Jeffreys $\operatorname{Beta}(1/2, 1/2)$.

Con 4 inscripciones de 10:

| Prior | Media posterior |
| --- | --- |
| escéptico | $6/20 = 0.300$ |
| plano | $5/12 = 0.417$ |
| optimista | $12/20 = 0.600$ |
| Jeffreys | $4.5/11 = 0.409$ |

$\Delta = 0.600 - 0.300 = 0.300$: con 10 visitantes el prior decide buena parte de la respuesta.

Con 40 de 100, las medias son $0.382$, $0.402$, $0.436$ y $0.401$, y $\Delta = 0.054$.

:::figura[Cuatro inscripciones de diez: las conclusiones dependen del prior]{componente="PriorLab"}
```yaml
modo: sensibilidad
exitos: 4
ensayos: 10
priors:
  - nombre: escéptico
    a: 2
    b: 8
  - nombre: plano
    a: 1
    b: 1
  - nombre: optimista
    a: 8
    b: 2
  - nombre: Jeffreys
    a: 0.5
    b: 0.5
```
:::

## Propiedades

- **Decrece con los datos.** En modelos regulares, la influencia del prior sobre la media posterior es de orden $1/n$.
- **Depende de la cantidad reportada.** Las colas (probabilidades de eventos raros, intervalos extremos) son más sensibles que la media.
- **Sensibilidad local.** En lugar de unos pocos priors se puede medir la derivada de la cantidad de interés respecto a los hiperparámetros.
- **Clases de priors.** La robustez bayesiana considera familias enteras, como todas las distribuciones con cierta media o todas las contaminaciones $(1 - \varepsilon)\pi_0 + \varepsilon q$, y reporta los extremos.
- **Comparación de modelos.** Los factores de Bayes son mucho más sensibles al prior que las estimaciones: un prior más ancho cambia la evidencia aunque la posterior casi no cambie.

## Errores comunes

- **Probar solo priors parecidos.** Comparar $\operatorname{Beta}(1,1)$ con $\operatorname{Beta}(1.1, 1)$ no es un análisis de sensibilidad; los priors deben cubrir posturas razonables distintas.
- **Elegir el prior que da el resultado deseado.** El análisis se reporta completo; elegir después el más favorable invalida la inferencia.
- **Concluir que no hubo sensibilidad porque las medias coinciden.** Una decisión que depende de una probabilidad de cola puede cambiar aunque las medias casi no se muevan.

## Conexiones

Complementa la [[elicitacion-de-priors]] y la elección de [[priors-debilmente-informativos]]. Se apoya en la [[distribucion-posterior]] del [[modelo-beta-binomial]] para el caso de proporciones, y se aplica igual a cualquier modelo. En experimentos en línea es parte del reporte de [[prueba-a-b|pruebas A/B]].

## Formulario

:::formula[Rango de las conclusiones]
$$
\Delta = \max_{j} \mathbb{E}[g(\theta) \mid x, \pi_j] - \min_{j} \mathbb{E}[g(\theta) \mid x, \pi_j]
$$
- $\pi_j$: prior $j$ del conjunto comparado.
- $g(\theta)$: cantidad de interés.
- $x$: datos.
:::

:::formula[Media posterior beta-binomial con cada prior]
$$
\mathbb{E}[p \mid x, \pi_j] = \frac{a_j + x}{a_j + b_j + n}
$$
- $a_j, b_j$: parámetros del prior $j$.
- $x$: éxitos; $n$: ensayos.
:::

:::formula[Diferencia entre dos priors]
$$
\mathbb{E}[p \mid x, \pi_1] - \mathbb{E}[p \mid x, \pi_2] = O\!\left(\frac{1}{n}\right)
$$
- $O(1/n)$: decrece en proporción a $1/n$ cuando $n$ crece.
:::

:::formula[Clase de contaminación]
$$
\pi = (1 - \varepsilon)\,\pi_0 + \varepsilon\, q
$$
- $\pi_0$: prior base; $q$: distribución contaminante arbitraria.
- $\varepsilon \in [0, 1]$: grado de contaminación.
:::
