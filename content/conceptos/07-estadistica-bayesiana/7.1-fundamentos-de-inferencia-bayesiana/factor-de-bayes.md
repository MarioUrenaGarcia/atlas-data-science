---
id: factor-de-bayes
titulo: Factor de Bayes
titulo_en: Bayes factor
alias:
  - cociente de evidencias
  - razón de verosimilitudes marginales
modulo: 7
submodulo: '7.1'
orden: 27
nivel: intermedio
prerrequisitos:
  - evidencia-o-verosimilitud-marginal
  - hipotesis-nula-y-alternativa
relaciones:
  - tipo: contrasta
    id: valor-p
  - tipo: relacionado
    id: comparacion-bayesiana-de-modelos
etiquetas:
  - comparación de modelos
  - evidencia
  - pruebas de hipótesis bayesianas
  - escala de Jeffreys
resumen: >
  Cociente de las evidencias de dos modelos: cuánto más probable hacen los datos un modelo que el otro.
  Multiplica los momios previos entre modelos para dar los momios posteriores.
formula: 'B_{21} = \frac{p(y \mid M_2)}{p(y \mid M_1)}'
visualizacion:
  componente: ModelLab
  parametros:
    modo: factor
    modelos:
      - nombre: justa
        valor: 0.5
      - nombre: cargada
        a: 1
        b: 1
    datos: [1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1]
    contexto: 'Una moneda de un juego de feria cae águila 39 veces en 60 lanzamientos. Modelo "justa": p = 0.5; modelo "cargada": p desconocida con prior uniforme.'
referencias:
  - clave: gelman-bda
  - clave: wasserman
  - clave: degroot
publicado: true
---

## Intuición

Un inspector lanza 60 veces la moneda de un juego de feria y obtiene 39 águilas. Tiene dos explicaciones: la moneda es justa ($p = 0.5$), o está cargada con una probabilidad de águila desconocida, que antes de lanzar podría ser cualquiera entre 0 y 1.

El factor de Bayes compara qué tan bien predijo cada modelo los datos antes de verlos. El modelo "justa" apostó todo a $p = 0.5$; el modelo "cargada" repartió su apuesta entre todos los valores, incluidos los muy extremos. Con 39 de 60, el modelo "cargada" predijo un poco mejor: el factor es 2.37, evidencia "apenas digna de mención" según la escala de Jeffreys.

Una prueba clásica daría un valor p cercano a 0.03 y muchos analistas declararían la moneda cargada. El factor de Bayes es más cauto porque el modelo alternativo pagó un precio por su vaguedad: asignó probabilidad a valores de $p$ como 0.95, que los datos contradicen.

## Definición

:::definicion[Factor de Bayes]
Para dos modelos $M_1$ y $M_2$ con evidencias $p(y \mid M_k) = \int p(y \mid \theta_k, M_k)\,p(\theta_k \mid M_k)\,d\theta_k$,
$$
B_{21} = \frac{p(y \mid M_2)}{p(y \mid M_1)}, \qquad \frac{P(M_2 \mid y)}{P(M_1 \mid y)} = B_{21} \cdot \frac{P(M_2)}{P(M_1)}.
$$
:::

donde $y$ son los datos; $\theta_k$ los parámetros del modelo $k$; $p(\theta_k \mid M_k)$ su prior; $P(M_k)$ la probabilidad previa del modelo y $P(M_k \mid y)$ la posterior. $B_{21} > 1$ favorece a $M_2$.

Para un modelo puntual $M_1: p = p_0$ anidado en $M_2: p \sim \pi$, se cumple la razón de Savage-Dickey:
$$
B_{21} = \frac{\pi(p_0)}{\pi(p_0 \mid y)},
$$
el cociente entre la densidad previa y la posterior de $p$ en $p_0$ bajo $M_2$.

## Cómo usar la visualización

A la izquierda, la trayectoria del logaritmo en base 10 del factor de Bayes a favor de "cargada" después de cada lanzamiento, con líneas en los umbrales 3, 10, 30 y 100 (y sus recíprocos). A la derecha, el prior uniforme y la posterior de $p$ bajo "cargada"; los puntos en $p = 0.5$ muestran la razón de Savage-Dickey.

Experimentos sugeridos:

1. Avanza y observa que el factor sube y baja: tras 20 lanzamientos (13 águilas) es 0.64 y favorece a "justa".
2. Al final, compara las lecturas: densidad previa 1 y posterior 0.422 en $p = 0.5$, cociente 2.37.
3. Observa que nunca se cruza la línea de $B = 3$: los datos no son concluyentes.

## Ejemplo

$M_1$: $p = 0.5$. $M_2$: $p \sim \operatorname{Beta}(1, 1)$. Datos: 39 águilas en 60.

1. Evidencia de $M_1$: $0.5^{60}$.
2. Evidencia de $M_2$: $\int_0^1 p^{39}(1-p)^{21}\,dp = B(40, 22)$.
3. $B_{21} = B(40, 22)/0.5^{60} = 2.37$.
4. Savage-Dickey: la posterior bajo $M_2$ es $\operatorname{Beta}(40, 22)$ y su densidad en 0.5 es $0.422$; $1/0.422 = 2.37$.
5. Con momios previos 1 a 1, $P(M_2 \mid y) = 2.37/3.37 = 0.70$.

:::figura[Sesenta lanzamientos con 39 águilas: factor de Bayes 2.37]{componente="ModelLab"}
```yaml
modo: factor
modelos:
  - nombre: justa
    valor: 0.5
  - nombre: cargada
    a: 1
    b: 1
datos: [1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1]
```
:::

## Propiedades

- **Escala de Jeffreys.** $B$ entre 1 y 3: apenas digna de mención; 3 a 10: sustancial; 10 a 30: fuerte; 30 a 100: muy fuerte; más de 100: decisiva.
- **Puede favorecer a la nula.** A diferencia de un valor p, acumula evidencia a favor del modelo simple: con 30 águilas en 60, $B_{21} = 0.16$, es decir, 6.25 a 1 a favor de "justa".
- **Sensible al prior.** Un prior más ancho bajo $M_2$ reparte más la apuesta y baja el factor, aun con los mismos datos (paradoja de Jeffreys-Lindley).
- **Penaliza la complejidad.** La evidencia promedia la verosimilitud sobre el prior; los modelos flexibles pagan por los valores que no se usan.
- **Requiere priors propios** en los parámetros que no comparten los modelos.

:::figura[Con 30 águilas en 60 el factor cae a 0.16 y favorece a la moneda justa]{componente="ModelLab"}
```yaml
modo: factor
modelos:
  - nombre: justa
    valor: 0.5
  - nombre: cargada
    a: 1
    b: 1
datos: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0]
```
:::

## Errores comunes

- **Leerlo como probabilidad posterior del modelo.** El factor actualiza momios; la probabilidad del modelo depende también de los momios previos.
- **Usar priors impropios o arbitrariamente anchos.** La constante del prior entra en la evidencia; con un prior plano en toda la recta el factor favorece siempre al modelo simple.
- **Equipararlo con el valor p.** Con muchos datos, un valor p de 0.03 puede coexistir con un factor de Bayes que favorece a la nula.

## Conexiones

Es el cociente de dos [[evidencia-o-verosimilitud-marginal|evidencias]] y la alternativa bayesiana a la [[hipotesis-nula-y-alternativa|prueba de hipótesis]] basada en el [[valor-p]]. Con más de dos modelos se usa en la [[comparacion-bayesiana-de-modelos]] y el [[promedio-bayesiano-de-modelos]].

## Formulario

:::formula[Factor de Bayes]
$$
B_{21} = \frac{p(y \mid M_2)}{p(y \mid M_1)}
$$
- $p(y \mid M_k)$: evidencia del modelo $k$.
- $B_{21} > 1$ favorece a $M_2$.
:::

:::formula[Momios posteriores]
$$
\frac{P(M_2 \mid y)}{P(M_1 \mid y)} = B_{21}\,\frac{P(M_2)}{P(M_1)}
$$
- $P(M_k)$: probabilidad previa del modelo; $P(M_k \mid y)$: posterior.
:::

:::formula[Moneda justa frente a uniforme]
$$
B_{21} = \frac{B(x + 1,\ n - x + 1)}{0.5^{n}}
$$
- $x$: águilas; $n$: lanzamientos; $B$: función beta.
:::

:::formula[Razón de Savage-Dickey]
$$
B_{21} = \frac{\pi(p_0)}{\pi(p_0 \mid y)}
$$
- $\pi$: prior de $p$ bajo $M_2$; $\pi(\cdot \mid y)$: su posterior.
- $p_0$: valor fijado por el modelo puntual $M_1$.
:::
