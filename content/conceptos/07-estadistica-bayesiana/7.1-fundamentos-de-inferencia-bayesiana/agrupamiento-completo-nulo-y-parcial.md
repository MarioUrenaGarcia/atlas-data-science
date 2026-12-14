---
id: agrupamiento-completo-nulo-y-parcial
titulo: Agrupamiento completo, nulo y parcial
titulo_en: Complete, no and partial pooling
alias:
  - pooling completo, nulo y parcial
  - complete pooling
  - partial pooling
modulo: 7
submodulo: '7.1'
orden: 32
nivel: intermedio
prerrequisitos:
  - modelos-jerarquicos
relaciones:
  - tipo: relacionado
    id: contraccion-jerarquica
etiquetas:
  - modelos multinivel
  - agrupamiento
  - sesgo y varianza
  - estimación por grupos
resumen: >
  Tres formas de estimar los efectos de varios grupos: cada uno por separado (nulo), todos iguales
  (completo) o el compromiso jerárquico (parcial), que se adapta a cuánto difieren los grupos.
formula: '\hat{\theta}_j^{\text{nulo}} = y_j,\quad \hat{\theta}_j^{\text{completo}} = \bar{y}_{\text{pond}},\quad \hat{\theta}_j^{\text{parcial}} = \mathbb{E}[\theta_j \mid y]'
visualizacion:
  componente: HierarchyLab
  parametros:
    modo: agrupamiento
    grupos:
      - nombre: San José
        y: 78
        s: 6
      - nombre: Central
        y: 85
        s: 3
      - nombre: La Paz
        y: 72
        s: 8
      - nombre: Rural
        y: 90
        s: 9
      - nombre: General
        y: 81
        s: 2
      - nombre: Norte
        y: 69
        s: 5
    eje: satisfacción de pacientes (0 a 100)
    tauMax: 20
    contexto: Puntaje medio de satisfacción de pacientes en 6 hospitales de una red; los hospitales pequeños tienen errores mayores.
referencias:
  - clave: gelman-bda
    capitulo: '5.5'
  - clave: mcelreath
  - clave: james-isl
publicado: true
---

## Intuición

Una red de salud mide la satisfacción de pacientes en 6 hospitales. El hospital Rural obtuvo 90 puntos, el más alto, pero con muy pocas encuestas (error de 9). Hay tres maneras de reportar su resultado.

Sin agrupamiento, cada hospital se juzga solo con sus encuestas: Rural queda en 90, aunque ese número podría bajar mucho con más encuestas. Con agrupamiento completo, se supone que todos los hospitales son iguales y se reporta el promedio de la red, 80.7, para todos: se pierde lo que distingue a cada uno. Con agrupamiento parcial, cada hospital se ubica entre su propio dato y el promedio de la red, más cerca del promedio cuanto menos información tiene: Rural queda en 83.0.

El agrupamiento parcial no es una regla fija, sino el resultado del modelo jerárquico: la red "decide" cuánto agrupar según cuánto difieren realmente los hospitales.

## Definición

:::definicion[Tres estrategias de agrupamiento]
Con estimaciones $y_j$ y errores $s_j$, $j = 1, \dots, J$:
$$
\hat{\theta}_j^{\text{nulo}} = y_j, \qquad \hat{\theta}_j^{\text{completo}} = \bar{y}_{\text{pond}} = \frac{\sum_i y_i/s_i^2}{\sum_i 1/s_i^2}, \qquad \hat{\theta}_j^{\text{parcial}} = \mathbb{E}[\theta_j \mid y],
$$
donde la última es la media posterior en el modelo jerárquico $\theta_j \sim \mathcal{N}(\mu, \tau^2)$.
:::

donde $\theta_j$ es el efecto del grupo $j$; $\bar{y}_{\text{pond}}$ la media ponderada por precisión; $\mu$ y $\tau$ la media y la desviación entre grupos.

El agrupamiento nulo equivale a $\tau = \infty$ y el completo a $\tau = 0$; el parcial promedia sobre la posterior de $\tau$.

## Cómo usar la visualización

Cada fila es un hospital: el círculo hueco es su dato con dos errores estándar y el punto azul la estimación en la etapa actual. La animación viaja del agrupamiento nulo (punto sobre el dato) al parcial y luego al completo (todos sobre la línea ámbar). Las lecturas comparan las tres estimaciones del hospital con mayor error.

Experimentos sugeridos:

1. Detén la animación a la mitad (agrupamiento parcial) y observa que General casi no se movió y Rural recorrió tres cuartas partes del camino hacia la media.
2. Compara las desviaciones de Rural: 9.0 sin agrupar, 5.9 con agrupamiento parcial.
3. Al final, todos los puntos coinciden en 80.7: el agrupamiento completo ignora las diferencias.

## Ejemplo

Seis hospitales; prior plano en $\mu$ y uniforme en $\tau \in [0, 20]$.

| Hospital | Dato | Parcial | Completo |
| --- | --- | --- | --- |
| San José | $78 \pm 6$ | $78.9 \pm 4.4$ | $80.7$ |
| Central | $85 \pm 3$ | $83.4 \pm 2.9$ | $80.7$ |
| La Paz | $72 \pm 8$ | $76.9 \pm 5.6$ | $80.7$ |
| Rural | $90 \pm 9$ | $83.0 \pm 5.9$ | $80.7$ |
| General | $81 \pm 2$ | $80.8 \pm 1.9$ | $80.7$ |
| Norte | $69 \pm 5$ | $74.1 \pm 5.0$ | $80.7$ |

El agrupamiento completo tiene error estándar $1.5$ para todos, pero ese número es engañoso porque supone $\tau = 0$; la posterior da $\mathbb{E}[\tau \mid y] = 6.5$.

:::figura[Seis hospitales: del dato de cada uno a la media de la red]{componente="HierarchyLab"}
```yaml
modo: agrupamiento
grupos:
  - nombre: San José
    y: 78
    s: 6
  - nombre: Central
    y: 85
    s: 3
  - nombre: La Paz
    y: 72
    s: 8
  - nombre: Rural
    y: 90
    s: 9
  - nombre: General
    y: 81
    s: 2
  - nombre: Norte
    y: 69
    s: 5
eje: satisfacción de pacientes (0 a 100)
tauMax: 20
```
:::

## Propiedades

- **Sesgo y varianza.** El agrupamiento nulo es insesgado pero de varianza alta; el completo tiene varianza baja pero sesgo si los grupos difieren; el parcial equilibra ambos.
- **Se adapta a los datos.** Si los grupos difieren mucho, el parcial se acerca al nulo; si se parecen, al completo.
- **Grupos nuevos.** Solo el modelo jerárquico da una predicción razonable para un hospital sin datos: $\mathcal{N}(\mu, \tau^2)$, con la incertidumbre de ambos.
- **Grupos con un solo dato.** El agrupamiento nulo no puede estimar su variabilidad; el parcial sí, usando a los demás.

## Errores comunes

- **Elegir entre nulo y completo con una prueba de homogeneidad.** Una prueba no significativa no justifica suponer $\tau = 0$; el agrupamiento parcial evita la decisión binaria.
- **Interpretar el error estándar del agrupamiento completo como el de cada grupo.** Solo es válido si todos los grupos son idénticos.
- **Creer que el agrupamiento parcial favorece a los grupos grandes.** Los grupos grandes simplemente dependen menos del resto; los pequeños no son penalizados, sino estabilizados.

## Conexiones

Los tres casos son límites de los [[modelos-jerarquicos]], y el paso de uno a otro es la [[contraccion-jerarquica]]. El mismo compromiso aparece en el dilema entre sesgo y varianza del aprendizaje automático.

## Formulario

:::formula[Sin agrupamiento]
$$
\hat{\theta}_j = y_j, \qquad \operatorname{ee}(\hat{\theta}_j) = s_j
$$
- $y_j$: estimación del grupo; $s_j$: su error estándar.
:::

:::formula[Agrupamiento completo]
$$
\hat{\theta}_j = \bar{y}_{\text{pond}} = \frac{\sum_i y_i / s_i^2}{\sum_i 1/s_i^2}, \qquad \operatorname{ee} = \Big(\sum_i 1/s_i^2\Big)^{-1/2}
$$
- Media ponderada por precisión, la misma para todos los grupos.
:::

:::formula[Agrupamiento parcial]
$$
\hat{\theta}_j = \mathbb{E}[\theta_j \mid y] = \int \big[(1 - B_j(\tau))\,y_j + B_j(\tau)\,\mathbb{E}[\mu \mid \tau, y]\big]\,p(\tau \mid y)\,d\tau
$$
- $B_j(\tau) = s_j^2/(s_j^2 + \tau^2)$: factor de contracción.
- $p(\tau \mid y)$: posterior de la desviación entre grupos.
:::
