---
id: contraccion-jerarquica
titulo: Contracción jerárquica
titulo_en: Hierarchical shrinkage
alias:
  - shrinkage jerárquico
  - encogimiento hacia la media
  - préstamo de fuerza
modulo: 7
submodulo: '7.1'
orden: 31
nivel: intermedio
prerrequisitos:
  - modelos-jerarquicos
relaciones:
  - tipo: relacionado
    id: estimadores-de-contraccion
  - tipo: relacionado
    id: estimador-de-james-stein
etiquetas:
  - modelos multinivel
  - contracción
  - factor de contracción
  - regresión a la media
resumen: >
  Acercamiento de las estimaciones de cada grupo hacia la media común en un modelo jerárquico. Es mayor
  para los grupos con más error y cuando la dispersión entre grupos es pequeña.
formula: '\hat{\theta}_j = (1 - B_j)\,y_j + B_j\,\mu,\qquad B_j = \frac{s_j^2}{s_j^2 + \tau^2}'
visualizacion:
  componente: HierarchyLab
  parametros:
    modo: contraccion
    grupos:
      - nombre: Centro
        y: 12
        s: 6
      - nombre: Norte
        y: -4
        s: 3
      - nombre: Oriente
        y: 6
        s: 8
      - nombre: Poniente
        y: 15
        s: 7
      - nombre: Sur
        y: 2
        s: 2
      - nombre: Aeropuerto
        y: 9
        s: 5
      - nombre: Industrial
        y: -1
        s: 4
    eje: retraso medio de entrega (min)
    tauMax: 15
    contexto: Retraso medio de las entregas respecto a la hora prometida en 7 sucursales de una paquetería, con su error estándar.
referencias:
  - clave: gelman-bda
    capitulo: '5.5'
  - clave: mcelreath
  - clave: wasserman
publicado: true
---

## Intuición

Una paquetería compara el retraso medio de sus entregas en 7 sucursales. La sucursal Poniente muestra 15 minutos de retraso, pero con pocas entregas medidas (error de 7 minutos); la sucursal Sur muestra 2 minutos con muchísimas entregas (error de 2 minutos).

Un modelo jerárquico no toma esos números al pie de la letra. Cada estimación se acerca a la media de todas las sucursales, y cuánto se acerca depende de dos cosas: lo ruidosa que es (su error $s_j$) y lo distintas que son las sucursales entre sí (la desviación $\tau$). Con $\tau = 6$ minutos, Poniente baja de 15 a 8.7, mientras que Sur pasa de 2 a 2.2.

Es la forma bayesiana de la regresión a la media: los valores extremos medidos con poca precisión suelen deberse en parte al azar, y la mejor predicción de su desempeño futuro está más cerca del promedio.

## Definición

:::definicion[Contracción en el modelo jerárquico normal]
Dado $\mu$ y $\tau$, la media posterior del efecto del grupo $j$ es
$$
\mathbb{E}[\theta_j \mid \mu, \tau, y] = (1 - B_j)\,y_j + B_j\,\mu, \qquad B_j = \frac{s_j^2}{s_j^2 + \tau^2} \in [0, 1].
$$
:::

donde $y_j$ es la estimación del grupo; $s_j$ su error estándar; $\mu$ la media común; $\tau$ la desviación entre grupos; $B_j$ el factor de contracción (la fracción del camino hacia $\mu$ que recorre el grupo).

Con $\tau \to \infty$, $B_j \to 0$ y no hay contracción; con $\tau = 0$, $B_j = 1$ y todos los grupos toman el valor $\mu$. En el análisis bayesiano completo se promedia sobre la posterior de $\tau$ y $\mu$.

## Cómo usar la visualización

La animación baja $\tau$ desde 15 hasta 0. A la izquierda, cada sucursal se mueve desde su dato (círculo hueco) hacia la media común. A la derecha, las curvas muestran la estimación de cada sucursal como función de $\tau$; la línea vertical oscura marca el $\tau$ actual y la curva gris discontinua indica dónde está la posterior de $\tau$. A la izquierda, la línea discontinua es la media común.

Experimentos sugeridos:

1. Detén la animación en $\tau = 6$ y compara los factores: 0.10 para Sur y 0.64 para Oriente.
2. Observa en las curvas que Sur casi no se mueve hasta que $\tau$ es muy chico, mientras Poniente baja desde el principio.
3. Llega a $\tau = 0$ y comprueba que todas valen 2.1, la media ponderada por precisión.

## Ejemplo

Siete sucursales; se evalúa la contracción en $\tau = 6$ minutos, cerca de $\mathbb{E}[\tau \mid y] = 6.0$.

1. Media común dado $\tau = 6$: $\mu = 4.2$ minutos.
2. Poniente ($y = 15$, $s = 7$): $B = 49/(49 + 36) = 0.58$, estimación $0.42 \cdot 15 + 0.58 \cdot 4.2 = 8.7$.
3. Sur ($y = 2$, $s = 2$): $B = 4/40 = 0.10$, estimación $2.2$.
4. Norte ($y = -4$, $s = 3$): $B = 0.20$, estimación $-2.4$.
5. Con $\tau = 3$ la contracción es mayor: Poniente queda en 4.9.

:::figura[Siete sucursales: las estimaciones se contraen hacia la media cuando τ baja]{componente="HierarchyLab"}
```yaml
modo: contraccion
grupos:
  - nombre: Centro
    y: 12
    s: 6
  - nombre: Norte
    y: -4
    s: 3
  - nombre: Oriente
    y: 6
    s: 8
  - nombre: Poniente
    y: 15
    s: 7
  - nombre: Sur
    y: 2
    s: 2
  - nombre: Aeropuerto
    y: 9
    s: 5
  - nombre: Industrial
    y: -1
    s: 4
eje: retraso medio de entrega (min)
tauMax: 15
```
:::

## Propiedades

- **Más contracción para grupos ruidosos.** $B_j$ crece con $s_j$: los grupos con pocos datos dependen más de los demás.
- **Menor error total.** En promedio sobre los grupos, las estimaciones contraídas tienen menor error cuadrático que las separadas cuando $J \ge 3$, como muestra el [[estimador-de-james-stein]].
- **Varianza posterior reducida.** Dado $\tau$, la varianza de $\theta_j$ es $1/(1/s_j^2 + 1/\tau^2)$, menor que $s_j^2$.
- **El orden puede cambiar.** Un grupo extremo medido con mucho ruido puede quedar por debajo de uno menos extremo pero preciso.
- **Hacia la media del grupo, no hacia cero.** El blanco de la contracción es $\mu$, estimada con todos los grupos; con predictores en el nivel superior, el blanco es la predicción de cada grupo.

## Errores comunes

- **Pensar que la contracción es un ajuste arbitrario.** Es consecuencia de la regla de Bayes con el prior jerárquico; su magnitud la determinan los datos.
- **Reportar el grupo con el valor observado más alto como "el mejor".** Con errores distintos, el ranking debe hacerse con las estimaciones contraídas.
- **Fijar $\tau$ en un valor y olvidar su incertidumbre.** La posterior de $\tau$ suele ser ancha; fijarla da intervalos demasiado angostos.

## Conexiones

Es el fenómeno central de los [[modelos-jerarquicos]] y la versión bayesiana de los [[estimadores-de-contraccion]] como el [[estimador-de-james-stein]]. Sus casos límite son el [[agrupamiento-completo-nulo-y-parcial|agrupamiento nulo y el completo]].

## Formulario

:::formula[Estimación contraída]
$$
\hat{\theta}_j = (1 - B_j)\,y_j + B_j\,\mu
$$
- $y_j$: estimación separada del grupo $j$; $\mu$: media común.
- $B_j$: factor de contracción.
:::

:::formula[Factor de contracción]
$$
B_j = \frac{s_j^2}{s_j^2 + \tau^2}
$$
- $s_j$: error estándar del grupo; $\tau$: desviación entre grupos.
:::

:::formula[Varianza dado τ]
$$
\operatorname{Var}(\theta_j \mid \mu, \tau, y) = \left(\frac{1}{s_j^2} + \frac{1}{\tau^2}\right)^{-1}
$$
- Suma de la precisión del dato y la del prior del grupo.
:::
