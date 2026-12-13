---
id: prior-de-jeffreys
titulo: Prior de Jeffreys
titulo_en: Jeffreys prior
alias:
  - regla de Jeffreys
  - prior invariante de Jeffreys
modulo: 7
submodulo: '7.1'
orden: 14
nivel: avanzado
prerrequisitos:
  - priors-no-informativos
  - informacion-de-fisher
relaciones:
  - tipo: caso-particular
    id: priors-de-referencia
etiquetas:
  - elección del prior
  - invarianza
  - información de Fisher
  - priors objetivos
resumen: >
  Prior proporcional a la raíz del determinante de la información de Fisher. Es invariante ante
  reparametrizaciones: calcularlo en una escala y transformarlo da lo mismo que calcularlo en la otra.
formula: 'p_J(\theta) \propto \sqrt{\det I(\theta)}'
visualizacion:
  componente: PriorLab
  parametros:
    modo: jeffreys
    exitos: 0
    ensayos: 10
    contexto: Eventos adversos graves en los primeros 10 pacientes de un ensayo; ninguno presentó el evento.
referencias:
  - clave: gelman-bda
    capitulo: '2.8'
  - clave: wasserman
  - clave: casella-berger
publicado: true
---

## Intuición

Un comité de seguridad revisa los primeros 10 pacientes de un ensayo clínico: ninguno tuvo un evento adverso grave. Quiere una estimación de la tasa de eventos que no dependa de una opinión previa, y descubre que el prior "uniforme" cambia según se mida la tasa, los momios o los log-momios.

Jeffreys propuso una regla que no depende de esa elección: poner más probabilidad previa donde el modelo distingue mejor entre valores cercanos del parámetro. Esa capacidad de distinguir es la información de Fisher. Para una proporción, los datos discriminan mucho mejor entre $p = 0.01$ y $p = 0.02$ que entre $0.50$ y $0.51$, así que el prior de Jeffreys sube cerca de 0 y de 1.

La ventaja es la coherencia: si un analista calcula el prior de Jeffreys para $p$ y otro lo calcula para los log-momios, sus creencias son la misma distribución vista en dos ejes. Con datos extremos, como 0 eventos, el prior de Jeffreys da una estimación más cercana a cero que el uniforme.

## Definición

:::definicion[Prior de Jeffreys]
Para un modelo $p(x \mid \theta)$ con información de Fisher $I(\theta)$, el prior de Jeffreys es
$$
p_J(\theta) \propto \sqrt{\det I(\theta)}, \qquad I(\theta) = -\mathbb{E}\!\left[\frac{\partial^2 \log p(X \mid \theta)}{\partial \theta\, \partial \theta^\top}\right].
$$
:::

donde $\theta$ es el parámetro (escalar o vector); $I(\theta)$ es la información de Fisher de una observación; $\det$ es el determinante (en una dimensión, el propio valor); la esperanza se toma sobre $X \sim p(x \mid \theta)$.

**Invarianza.** Si $\phi = g(\theta)$ con $g$ biyectiva y derivable, la información se transforma como $I_\phi(\phi) = I_\theta(\theta)\,(d\theta/d\phi)^2$, de modo que
$$
\sqrt{I_\phi(\phi)} = \sqrt{I_\theta(\theta)}\left|\frac{d\theta}{d\phi}\right|,
$$
que es exactamente la regla del jacobiano para transformar densidades.

Para un ensayo de Bernoulli, $I(p) = 1/(p(1-p))$, y el prior es $p_J(p) = \dfrac{1}{\pi\sqrt{p(1-p)}}$, es decir $\operatorname{Beta}(1/2, 1/2)$.

## Cómo usar la visualización

Se comparan el prior de Jeffreys (verde) y el uniforme (azul) en la escala de $p$ y en la de los log-momios $\theta$. La línea ámbar discontinua del panel derecho es $\sqrt{I(\theta)}/\pi$ calculada directamente en $\theta$; coincide con el prior de Jeffreys transformado. Las curvas continuas son las posteriores.

Experimentos sugeridos:

1. Con 0 pacientes, verifica que la línea ámbar queda encima de la curva verde discontinua: es la invarianza.
2. Avanza hasta 10 pacientes sin eventos y compara las medias posteriores: 0.045 con Jeffreys y 0.083 con el uniforme.
3. En la figura de propiedades hay 3 eventos en 10; observa que los dos priors casi coinciden.

## Ejemplo

Datos: 0 eventos en $n = 10$ pacientes.

1. Con Jeffreys: posterior $\operatorname{Beta}(0 + 1/2,\ 10 + 1/2) = \operatorname{Beta}(0.5, 10.5)$, con media $0.5/11 = 0.045$, mediana $0.022$ e intervalo central al 95 % $[0.000,\ 0.217]$ (el extremo inferior es $0.00005$).
2. Con el uniforme: posterior $\operatorname{Beta}(1, 11)$, con media $1/12 = 0.083$, mediana $0.061$ e intervalo $[0.002,\ 0.285]$.
3. La información de Fisher en los log-momios es $I(\theta) = p(1-p)$, así que $\sqrt{I(\theta)}/\pi = \sqrt{p(1-p)}/\pi$; transformar $\operatorname{Beta}(1/2, 1/2)$ a $\theta$ da $\dfrac{1}{\pi\sqrt{p(1-p)}}\cdot p(1-p)$, la misma función.

:::figura[Cero eventos en 10 pacientes: Jeffreys Beta(0.5, 10.5) frente a uniforme Beta(1, 11)]{componente="PriorLab"}
```yaml
modo: jeffreys
exitos: 0
ensayos: 10
```
:::

## Propiedades

- **Invarianza ante reparametrización.** Es su propiedad definitoria.
- **Ejemplos.** Media normal con $\sigma$ conocida: $p_J(\mu) \propto 1$. Desviación normal con $\mu$ conocida: $p_J(\sigma) \propto 1/\sigma$. Tasa de Poisson: $p_J(\lambda) \propto \lambda^{-1/2}$. Proporción binomial: $\operatorname{Beta}(1/2, 1/2)$.
- **Puede ser impropio.** Los tres primeros ejemplos no integran a 1; la posterior existe si los datos aportan suficiente información.
- **Problemas en varias dimensiones.** Para $(\mu, \sigma)$ de una normal, la regla conjunta da $1/\sigma^2$, que se comporta peor que $1/\sigma$; por eso en varias dimensiones se prefieren los [[priors-de-referencia]].
- **Buenas propiedades frecuentistas.** En una dimensión, los intervalos creíbles con prior de Jeffreys tienen cobertura cercana a la nominal; el intervalo de Jeffreys para una proporción es un intervalo de confianza muy usado.

:::figura[Tres eventos en 10 pacientes: los dos priors casi coinciden]{componente="PriorLab"}
```yaml
modo: jeffreys
exitos: 3
ensayos: 10
```
:::

## Errores comunes

- **Confundir invariante con no informativo.** El prior de Jeffreys aporta información (por ejemplo, favorece los extremos de una proporción); lo que garantiza es coherencia entre escalas.
- **Aplicar la regla conjunta sin revisar.** En modelos con varios parámetros el prior de Jeffreys conjunto puede dar inferencias pobres, como en el caso normal con $1/\sigma^2$.
- **Olvidar que depende del modelo.** Se calcula con la información de Fisher del modelo de muestreo; el mismo parámetro tiene distinto prior de Jeffreys bajo un diseño binomial y uno binomial negativo, lo que viola el principio de verosimilitud.

## Conexiones

Resuelve la falta de invarianza de los [[priors-no-informativos]] usando la [[informacion-de-fisher]]. En una dimensión coincide con el prior de los [[priors-de-referencia]]. Para una proporción es la beta $\operatorname{Beta}(1/2, 1/2)$, un caso del [[modelo-beta-binomial]].

## Formulario

:::formula[Prior de Jeffreys]
$$
p_J(\theta) \propto \sqrt{\det I(\theta)}
$$
- $\theta$: parámetro; $I(\theta)$: información de Fisher de una observación.
- $\det$: determinante; en una dimensión, $\sqrt{I(\theta)}$.
:::

:::formula[Información de Fisher]
$$
I(\theta) = -\mathbb{E}\!\left[\frac{\partial^2 \log p(X \mid \theta)}{\partial\theta\,\partial\theta^\top}\right]
$$
- $p(X \mid \theta)$: modelo de una observación $X$.
- La esperanza se toma con $X \sim p(x \mid \theta)$.
:::

:::formula[Invarianza]
$$
\sqrt{I_\phi(\phi)} = \sqrt{I_\theta(\theta)}\left|\frac{d\theta}{d\phi}\right|, \qquad \phi = g(\theta)
$$
- $I_\theta$, $I_\phi$: información en cada parametrización.
- $|d\theta/d\phi|$: jacobiano del cambio de variable.
:::

:::formula[Caso de una proporción]
$$
p_J(p) = \frac{1}{\pi\sqrt{p(1-p)}} \;\Rightarrow\; p \mid x \sim \operatorname{Beta}\!\left(x + \tfrac12,\ n - x + \tfrac12\right)
$$
- $p$: probabilidad de éxito; $x$ éxitos en $n$ ensayos.
- $\pi$: constante que hace que el prior integre a 1.
:::
