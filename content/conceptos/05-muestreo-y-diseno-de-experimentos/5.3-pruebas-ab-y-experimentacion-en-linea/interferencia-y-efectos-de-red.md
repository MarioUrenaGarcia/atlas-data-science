---
id: interferencia-y-efectos-de-red
titulo: Interferencia y efectos de red
titulo_en: Interference and network effects
alias:
  - efectos de derrame
  - spillover
  - violación de SUTVA
  - aleatorización por conglomerados en redes
modulo: 5
submodulo: '5.3'
orden: 12
nivel: avanzado
prerrequisitos:
  - prueba-a-b
  - unidades-experimentales-y-unidades-de-observacion
  - muestreo-por-conglomerados
relaciones:
  - tipo: relacionado
    id: efectos-de-novedad-y-de-primacia
etiquetas:
  - interferencia
  - redes
  - derrame
  - aleatorización por conglomerados
  - SUTVA
resumen: >
  Situación en la que el tratamiento de un usuario afecta el resultado de otros, por ejemplo de sus
  contactos. La diferencia de medias deja de medir el efecto de lanzar el cambio a todos y suele
  subestimarlo.
formula: 'y_i = \tau\,T_i + \gamma\,\tau\,e_i + \varepsilon_i, \qquad \text{efecto total} = \tau(1 + \gamma)'
visualizacion:
  componente: ABTestSimulator
  parametros:
    modo: interferencia
    diseno: individual
    usuarios: 200
    comunidades: 8
    efecto: 1
    derrame: 0.6
    ruido: 1
    repeticiones: 300
    metrica: Mensajes enviados por usuario
referencias:
  - clave: kohavi
  - clave: hernan-robins
publicado: true
---

## Intuición

Una aplicación de mensajería prueba una función que facilita compartir fotos. Los usuarios que la reciben envían más mensajes, y sus contactos, aunque estén en el grupo de control, también reciben más mensajes y responden más. El grupo de control ya no representa "un mundo sin la función": está contaminado por el tratamiento de sus amigos. La diferencia entre grupos solo capta el efecto directo, y se pierde el efecto que se propaga por la red, que sí existiría si la función se lanzara a todos.

Esta **interferencia** rompe un supuesto básico de la prueba A/B: que el resultado de cada usuario depende solo de su propio tratamiento. Pasa en redes sociales, en mercados con dos lados (conductores y pasajeros compiten por los mismos viajes) y en subastas de anuncios con presupuesto compartido. La solución usual es aleatorizar grupos de usuarios muy conectados entre sí, como comunidades o ciudades completas, para que el tratamiento y el control queden separados.

## Definición

:::definicion[Interferencia]
Hay **interferencia** cuando el resultado potencial de la unidad $i$ depende del tratamiento asignado a otras unidades, no solo del suyo. Esto viola el supuesto de valor estable del tratamiento unitario (SUTVA), según el cual $y_i$ depende únicamente de $T_i$.
:::

Un modelo sencillo de efecto de red es
$$
y_i = \tau\,T_i + \gamma\,\tau\,e_i + \varepsilon_i, \qquad e_i = \frac{1}{|\mathcal{N}(i)|}\sum_{j \in \mathcal{N}(i)} T_j,
$$
donde $e_i$ es la fracción de vecinos tratados. El efecto de lanzar el cambio a todos frente a no lanzarlo a nadie es $\tau(1 + \gamma)$. Con aleatorización individual, tratados y controles tienen en promedio la misma fracción de vecinos tratados, y la diferencia de medias estima solo $\tau$. Con aleatorización por comunidades, si una fracción $w$ de los contactos queda dentro de la propia comunidad, la diferencia de medias estima aproximadamente $\tau(1 + \gamma w)$.

:::nota[Qué significa cada símbolo]
- $y_i$: resultado del usuario $i$.
- $T_i$: indicadora de que el usuario $i$ recibe el cambio.
- $\tau$: efecto directo del cambio sobre quien lo recibe.
- $\gamma$: fracción del efecto que se contagia de un vecino tratado.
- $\mathcal{N}(i)$: conjunto de vecinos del usuario $i$; $|\mathcal{N}(i)|$: cuántos son.
- $e_i$: fracción de vecinos tratados del usuario $i$.
- $\varepsilon_i$: variación propia del usuario.
- $w$: fracción de los contactos que quedan dentro de la misma comunidad.
:::

## Cómo usar la visualización

La red muestra 200 usuarios agrupados en 8 comunidades, coloreados según reciban el cambio o sean controles. El encabezado evalúa el modelo y la estimación del experimento actual. El histograma acumula las estimaciones de 300 experimentos con el diseño elegido; la línea las del otro diseño. Las marcas indican el efecto directo y el efecto total.

Experimentos sugeridos:

- Con la aleatorización por usuario, observa que las estimaciones se concentran cerca de 1, el efecto directo, y no de 1.6, el efecto total.
- Cambia a comunidades completas: la red se colorea por bloques y las estimaciones se acercan a 1.5.
- Lleva el derrame a 0: los dos diseños estiman lo mismo.

## Ejemplo

En la aplicación de mensajería, el efecto directo es $\tau = 1$ mensaje por usuario y el derrame es $\gamma = 0.6$.

1. Efecto de lanzar la función a todos: $1 \cdot (1 + 0.6) = 1.6$ mensajes.
2. Aleatorizando usuarios, cada usuario tiene en promedio la mitad de sus contactos tratados, sea tratado o control: el derrame aparece igual en los dos grupos y se cancela. Se estima $1$, un 37.5 % por debajo del efecto total.
3. Aleatorizando comunidades con 90 % de los contactos dentro de la propia comunidad: los tratados tienen cerca de $0.9 + 0.1 \cdot 0.5 = 0.95$ de vecinos tratados y los controles $0.05$.
4. Diferencia esperada: $1 + 0.6 \cdot (0.95 - 0.05) = 1.54$, mucho más cerca del efecto total.

:::figura[La misma red aleatorizada por comunidades completas: la mayoría de los contactos de cada usuario está en su mismo grupo y las estimaciones rondan 1.5.]{componente="ABTestSimulator"}
```yaml
modo: interferencia
diseno: conglomerados
usuarios: 200
comunidades: 8
efecto: 1
derrame: 0.6
ruido: 1
repeticiones: 300
metrica: Mensajes enviados por usuario
```
:::

## Propiedades

- **Sin interferencia, los dos diseños estiman lo mismo**; la diferencia entre ellos es una señal de efectos de red.
- **La aleatorización individual subestima un derrame positivo** y sobrestima uno negativo, como cuando tratados y controles compiten por un recurso.
- **Aleatorizar comunidades reduce el número efectivo de unidades**: la varianza depende del número de comunidades, como en el [[muestreo-por-conglomerados]].
- **El sesgo depende de qué tan bien separan las comunidades**: los contactos entre comunidades distintas siguen filtrando efecto hacia el control.

:::figura[Propiedad sin derrame: con γ = 0 el resultado de cada usuario depende solo de su tratamiento, y ambos diseños dan estimaciones centradas en el efecto directo.]{componente="ABTestSimulator"}
```yaml
modo: interferencia
diseno: individual
usuarios: 200
comunidades: 8
efecto: 1
derrame: 0
ruido: 1
repeticiones: 300
metrica: Mensajes enviados por usuario
```
:::

## Errores comunes

- **Creer que más usuarios corrigen el sesgo.** La interferencia produce sesgo, no ruido: con más usuarios la estimación se vuelve más precisa alrededor del valor equivocado.
- **Reportar la diferencia de medias como el efecto del lanzamiento** cuando hay interacción entre usuarios.
- **Analizar por usuario un experimento aleatorizado por comunidades**: la unidad de análisis debe ser la unidad aleatorizada, o el error estándar debe considerar los conglomerados.

:::figura[Error de aumentar el tamaño: con 300 usuarios aleatorizados uno por uno, las estimaciones siguen centradas en el efecto directo, lejos del efecto total de 1.6.]{componente="ABTestSimulator"}
```yaml
modo: interferencia
diseno: individual
usuarios: 300
comunidades: 10
efecto: 1
derrame: 0.6
ruido: 1
repeticiones: 300
metrica: Mensajes enviados por usuario
```
:::

## Conexiones

La interferencia viola el supuesto de que cada unidad responde solo a su tratamiento, central en la [[prueba-a-b]] y en la definición de [[unidades-experimentales-y-unidades-de-observacion]]: cuando las personas interactúan, la unidad experimental adecuada es el grupo. La aleatorización por comunidades es el equivalente experimental del [[muestreo-por-conglomerados]], con la misma pérdida de precisión. Al igual que los [[efectos-de-novedad-y-de-primacia]], es una razón por la que el efecto medido en un experimento puede diferir del efecto real del lanzamiento.

## Formulario

:::formula[Modelo con efecto de red]
$$
y_i = \tau\,T_i + \gamma\,\tau\,e_i + \varepsilon_i
$$

- $y_i$: resultado del usuario $i$; $T_i$: indicadora de tratamiento.
- $\tau$: efecto directo; $\gamma$: fracción que se contagia.
- $e_i$: fracción de vecinos tratados; $\varepsilon_i$: variación propia.
:::

:::formula[Fracción de vecinos tratados]
$$
e_i = \frac{1}{|\mathcal{N}(i)|}\sum_{j \in \mathcal{N}(i)} T_j
$$

- $e_i$: fracción de vecinos tratados del usuario $i$.
- $\mathcal{N}(i)$: vecinos del usuario $i$; $|\mathcal{N}(i)|$: cuántos son; $T_j$: tratamiento del vecino $j$.
:::

:::formula[Efecto total del lanzamiento]
$$
\tau(1 + \gamma)
$$

- $\tau$: efecto directo; $\gamma$: fracción del efecto que se contagia.
- Es la diferencia entre tratar a todos y no tratar a nadie.
:::

:::formula[Estimación con aleatorización por comunidades]
$$
\mathbb{E}[\bar{y}_T - \bar{y}_C] \approx \tau(1 + \gamma w)
$$

- $\mathbb{E}[\cdot]$: esperanza; $\bar{y}_T$, $\bar{y}_C$: medias de tratados y controles.
- $\tau$: efecto directo; $\gamma$: fracción que se contagia.
- $w$: fracción de contactos dentro de la propia comunidad.
:::
