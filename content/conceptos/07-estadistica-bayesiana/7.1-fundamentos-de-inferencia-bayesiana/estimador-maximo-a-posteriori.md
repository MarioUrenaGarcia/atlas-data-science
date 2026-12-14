---
id: estimador-maximo-a-posteriori
titulo: Estimador máximo a posteriori (MAP)
titulo_en: Maximum a posteriori estimate
alias:
  - MAP
  - moda posterior
  - estimador MAP
modulo: 7
submodulo: '7.1'
orden: 20
nivel: intermedio
prerrequisitos:
  - distribucion-posterior
relaciones:
  - tipo: contrasta
    id: media-y-mediana-posteriores
  - tipo: relacionado
    id: priors-debilmente-informativos
etiquetas:
  - estimación puntual
  - moda
  - optimización
  - regularización
resumen: >
  Valor del parámetro donde la densidad posterior es máxima. Equivale a máxima verosimilitud penalizada
  por el logaritmo del prior, pero depende de la parametrización elegida.
formula: '\hat{\theta}_{\text{MAP}} = \arg\max_\theta \big[\log p(x \mid \theta) + \log p(\theta)\big]'
visualizacion:
  componente: SummaryLab
  parametros:
    modo: map
    familia: beta
    a: 3
    b: 39
    eje: tasa de clics p
    contexto: Un anuncio nuevo recibió 2 clics en 40 impresiones; con prior uniforme la posterior es Beta(3, 39).
referencias:
  - clave: murphy
  - clave: bishop
    capitulo: '1.2'
  - clave: gelman-bda
publicado: true
---

## Intuición

Un equipo de mercadotecnia necesita un solo número para la tasa de clics de un anuncio nuevo: 2 clics en 40 impresiones. Con un prior uniforme, la posterior es una curva sesgada a la derecha. La respuesta más directa es tomar el punto más alto de esa curva, el valor "más creíble": el estimador máximo a posteriori o MAP.

Calcular el MAP es un problema de optimización: no hay que normalizar la posterior ni integrar nada, basta buscar el máximo de verosimilitud por prior. Por eso es la estimación bayesiana más usada en modelos grandes, y explica por qué la regularización (ridge, lasso) es un caso de inferencia bayesiana.

Tiene una debilidad: el "punto más alto" depende del eje. Si se expresa la tasa en log-momios, la curva cambia de forma (por el jacobiano) y su pico corresponde a otra tasa: en este ejemplo, 0.071 en lugar de 0.050. La mediana, en cambio, sí es la misma en las dos escalas.

## Definición

:::definicion[Estimador máximo a posteriori]
$$
\hat{\theta}_{\text{MAP}} = \arg\max_\theta\, p(\theta \mid x) = \arg\max_\theta \big[\log p(x \mid \theta) + \log p(\theta)\big].
$$
:::

donde $\theta$ es el parámetro; $p(\theta \mid x)$ es la densidad posterior; $p(x \mid \theta)$ es la verosimilitud; $p(\theta)$ es el prior. La evidencia $p(x)$ no depende de $\theta$ y no afecta al máximo.

Para $p \sim \operatorname{Beta}(a, b)$ con $a, b > 1$, el MAP es $\hat{p} = \dfrac{a - 1}{a + b - 2}$. Si se reparametriza con $\theta = \log(p/(1-p))$, la densidad de $\theta$ es proporcional a $p^{a}(1-p)^{b}$ y su máximo corresponde a $p = \dfrac{a}{a + b}$.

## Cómo usar la visualización

Se dibuja la misma posterior en la escala de la tasa $p$ (izquierda) y de los log-momios $\theta$ (derecha). La franja ámbar es el intervalo que todavía contiene el máximo en una búsqueda de sección dorada; se encoge en cada iteración. Al final aparece el MAP de cada escala y, en azul, la mediana.

Experimentos sugeridos:

1. Reproduce la búsqueda y observa que las dos franjas se encogen hacia picos distintos.
2. Compara las lecturas: MAP en $p$ igual a 0.050 y MAP en log-momios igual a 0.071 al devolverlo a $p$.
3. Comprueba que la mediana, 0.065, queda en el mismo punto relativo de ambas curvas.

## Ejemplo

Prior $\operatorname{Beta}(1, 1)$, 2 clics en 40 impresiones; posterior $\operatorname{Beta}(3, 39)$.

1. MAP en $p$: $\dfrac{3 - 1}{3 + 39 - 2} = \dfrac{2}{40} = 0.050$, igual a la proporción observada porque el prior es plano.
2. MAP en log-momios: la densidad de $\theta$ es $\propto p^{3}(1 - p)^{39}$, con máximo en $p = 3/42 = 0.071$.
3. Mediana posterior: $0.065$ en ambas escalas, porque $P(p \le m) = P(\theta \le \log\frac{m}{1-m})$.

:::figura[Posterior Beta(3, 39): el pico depende de la escala, la mediana no]{componente="SummaryLab"}
```yaml
modo: map
familia: beta
a: 3
b: 39
eje: tasa de clics p
```
:::

## Propiedades

- **Máxima verosimilitud penalizada.** Con prior plano, el MAP coincide con el estimador de máxima verosimilitud; un prior normal centrado en cero da la penalización ridge y uno de Laplace la penalización lasso.
- **No invariante.** Para una transformación $\phi = g(\theta)$ no lineal, en general $\hat{\phi}_{\text{MAP}} \neq g(\hat{\theta}_{\text{MAP}})$.
- **Pérdida 0-1.** Es el límite de los estimadores de Bayes con pérdida "acierto exacto o nada" cuando la tolerancia tiende a cero.
- **Puede ser poco representativo.** En posteriores sesgadas o multimodales, el pico puede estar lejos de donde está la mayor parte de la probabilidad, e incluso en el borde del espacio de parámetros.
- **Base de la aproximación de Laplace.** Una normal centrada en el MAP con la curvatura del logaritmo de la posterior aproxima la posterior completa.

## Errores comunes

- **Llamar bayesiano a un análisis que solo reporta el MAP.** Sin la incertidumbre posterior, el resultado es una estimación penalizada; la ventaja bayesiana está en la distribución completa.
- **Esperar que el MAP de una transformación sea la transformación del MAP.** Falla con cualquier cambio no lineal, como varianza frente a desviación estándar.
- **Usarlo con posteriores en forma de embudo.** En modelos jerárquicos el MAP conjunto puede estar en una varianza de grupo igual a cero, aunque la posterior tenga muy poca masa ahí.

## Conexiones

Generaliza la [[maxima-verosimilitud]] añadiendo el prior y resume la [[distribucion-posterior]] con un punto. Contrasta con la [[media-y-mediana-posteriores]], que dependen de toda la distribución. Los [[priors-debilmente-informativos]] actúan como regularizadores del MAP.

## Formulario

:::formula[Estimador MAP]
$$
\hat{\theta}_{\text{MAP}} = \arg\max_\theta \big[\log p(x \mid \theta) + \log p(\theta)\big]
$$
- $\theta$: parámetro; $x$: datos.
- $\log p(x \mid \theta)$: log-verosimilitud; $\log p(\theta)$: logaritmo del prior.
:::

:::formula[MAP de una beta]
$$
\hat{p}_{\text{MAP}} = \frac{a - 1}{a + b - 2}, \quad a, b > 1
$$
- $a, b$: parámetros de la posterior beta.
:::

:::formula[MAP en los log-momios, expresado en p]
$$
\sigma(\hat{\theta}_{\text{MAP}}) = \frac{a}{a + b}, \qquad \theta = \log\frac{p}{1 - p}
$$
- $\sigma(\theta) = 1/(1 + e^{-\theta})$: función logística que devuelve $p$.
- La densidad de $\theta$ es proporcional a $p^{a}(1 - p)^{b}$ por el jacobiano $p(1-p)$.
:::

:::formula[Ridge como MAP]
$$
\theta \sim \mathcal{N}(0, s^2) \;\Rightarrow\; \hat{\theta}_{\text{MAP}} = \arg\max_\theta \Big[\log p(x \mid \theta) - \frac{\theta^2}{2s^2}\Big]
$$
- $s$: desviación del prior normal.
- $\theta^2/(2s^2)$: penalización cuadrática.
:::
