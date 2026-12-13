---
id: pruebas-multivariantes
titulo: Pruebas multivariantes
titulo_en: Multivariate testing
alias:
  - prueba MVT
  - MVT
  - prueba A/B factorial
  - experimento multivariante
modulo: 5
submodulo: '5.3'
orden: 13
nivel: intermedio
prerrequisitos:
  - prueba-a-b
  - efectos-principales-e-interacciones
relaciones:
  - tipo: caso-particular
    id: disenos-factoriales
  - tipo: relacionado
    id: disenos-factoriales-fraccionados
etiquetas:
  - experimentación en línea
  - diseño factorial
  - interacciones
  - varios factores
resumen: >
  Experimento en línea que cambia varios elementos de una página a la vez y asigna cada usuario a una
  combinación. Con un diseño factorial, cada efecto se estima con todo el tráfico y se detectan
  interacciones entre elementos.
formula: '\hat{A} = \tfrac{1}{2}\big[(p_{21} + p_{22}) - (p_{11} + p_{12})\big], \qquad \widehat{AB} = \tfrac{1}{2}\big[(p_{22} - p_{21}) - (p_{12} - p_{11})\big]'
visualizacion:
  componente: ABTestSimulator
  parametros:
    modo: multivariante
    factores:
      - nombre: Título
        niveles: [Actual, Nuevo]
      - nombre: Botón
        niveles: [Gris, Verde]
    tasas:
      - [0.05, 0.055]
      - [0.056, 0.07]
    usuariosPorCelda: 20000
    metrica: Registro
referencias:
  - clave: kohavi
  - clave: montgomery-doe
publicado: true
---

## Intuición

Un sitio quiere probar un nuevo título y un nuevo color de botón en su página de registro. Podría correr dos pruebas A/B, una tras otra, pero tardaría el doble y no sabría si los dos cambios funcionan mejor juntos que por separado. Una **prueba multivariante** prueba ambos a la vez: cada visitante ve una de las cuatro combinaciones (título actual o nuevo, botón gris o verde), asignada al azar.

La ventaja es la misma que la de un diseño factorial en un laboratorio. Para medir el efecto del título se comparan todas las páginas con título nuevo contra todas las de título actual, sin importar el botón; así, cada efecto usa a todos los visitantes, no solo a la mitad. Además se puede medir la **interacción**: si el botón verde ayuda mucho más cuando se combina con el título nuevo, la combinación vale más que la suma de sus partes, algo que dos pruebas separadas nunca revelarían.

## Definición

:::definicion[Prueba multivariante 2 × 2]
Con dos factores $A$ y $B$, cada uno con dos niveles, cada unidad se asigna al azar a una de las cuatro combinaciones $(i, j)$, con $i, j \in \{1, 2\}$. Si $p_{ij}$ es la tasa observada en la combinación $(i, j)$, los efectos principales y la interacción se estiman con
$$
\hat{A} = \tfrac{1}{2}\big[(p_{21} + p_{22}) - (p_{11} + p_{12})\big], \qquad \hat{B} = \tfrac{1}{2}\big[(p_{12} + p_{22}) - (p_{11} + p_{21})\big],
$$
$$
\widehat{AB} = \tfrac{1}{2}\big[(p_{22} - p_{21}) - (p_{12} - p_{11})\big].
$$
:::

Con $n$ unidades por combinación, cada uno de estos estimadores tiene el mismo error estándar,
$$
\operatorname{EE} = \frac{1}{2}\sqrt{\sum_{i,j} \frac{p_{ij}(1 - p_{ij})}{n}},
$$
porque los tres son combinaciones de las cuatro tasas con coeficientes $\pm\tfrac{1}{2}$. Con $k$ factores de dos niveles hay $2^k$ combinaciones; cuando son demasiadas, se usa un diseño fraccionado.

:::nota[Qué significa cada símbolo]
- $A$, $B$: factores, por ejemplo título y botón; los subíndices 1 y 2 son sus niveles.
- $p_{ij}$: tasa de conversión observada con el nivel $i$ de $A$ y el nivel $j$ de $B$.
- $\hat{A}$, $\hat{B}$: efectos principales estimados, el cambio promedio al pasar del nivel 1 al 2.
- $\widehat{AB}$: interacción estimada, la mitad de la diferencia entre el efecto de $B$ con $A$ en nivel 2 y con $A$ en nivel 1.
- $n$: unidades por combinación; $\operatorname{EE}$: error estándar.
- $k$: número de factores.
:::

## Cómo usar la visualización

La cuadrícula muestra las cuatro combinaciones de título y botón; cada celda tiene su tasa de conversión, con un tono más oscuro cuanto mayor, y su margen de error. Al reproducir, el tráfico llega en 20 lotes hasta 20000 usuarios por combinación. El encabezado calcula el efecto del título y la interacción con las tasas actuales; las lecturas los comparan con los valores reales.

Experimentos sugeridos:

- Observa que con los primeros lotes los márgenes superan un punto porcentual, más del doble de la interacción real de 0.45 puntos; con todo el tráfico el margen baja a cerca de 0.3 puntos.
- Compara el efecto del título, cercano a un punto porcentual, con su margen: queda claramente separado de cero.
- Reinicia con otra semilla: las tasas cambian un poco, los efectos principales siguen claramente positivos y la interacción, más pequeña, varía más en relación con su tamaño.

## Ejemplo

Con 20000 usuarios por combinación, las conversiones son: título actual y botón gris 5.0 %, actual y verde 5.5 %, nuevo y gris 5.6 %, nuevo y verde 7.0 %.

1. Efecto del título: $\tfrac{1}{2}[(5.6 + 7.0) - (5.0 + 5.5)] = 1.05$ puntos porcentuales.
2. Efecto del botón: $\tfrac{1}{2}[(5.5 + 7.0) - (5.0 + 5.6)] = 0.95$ puntos.
3. Interacción: $\tfrac{1}{2}[(7.0 - 5.6) - (5.5 - 5.0)] = \tfrac{1}{2}(1.4 - 0.5) = 0.45$ puntos: el botón verde ayuda más con el título nuevo.
4. Error estándar: la suma de $p_{ij}(1 - p_{ij})$ es $0.0475 + 0.0520 + 0.0529 + 0.0651 = 0.2175$, y $\tfrac{1}{2}\sqrt{0.2175/20000} = 0.00165$, margen de $1.96 \cdot 0.165 = 0.32$ puntos. Los tres efectos son significativos.
5. Dos pruebas A/B separadas, cada una con 40000 usuarios por variante, darían la misma precisión para cada efecto principal, pero usarían el doble de tráfico total (160000 contra 80000) y no medirían la interacción.

:::figura[Una combinación aditiva: en una tienda en línea, el texto del envío y la foto del producto mejoran la compra cada uno por su lado, sin interacción.]{componente="ABTestSimulator"}
```yaml
modo: multivariante
factores:
  - nombre: Envío
    niveles: [Sin aviso, Gratis]
  - nombre: Foto
    niveles: [Fija, Galería]
tasas:
  - [0.03, 0.036]
  - [0.04, 0.046]
usuariosPorCelda: 20000
metrica: Compra
```
:::

## Propiedades

- **Cada efecto principal usa a todas las unidades**: con el mismo tráfico total, el diseño factorial es tan preciso para cada efecto como una prueba A/B dedicada a él.
- **Detecta interacciones**, que con pruebas separadas pasan inadvertidas o se confunden con efectos principales.
- **El número de combinaciones crece como $2^k$**: con muchos factores, cada combinación recibe poco tráfico y se recurre a diseños fraccionados.
- **Cuando hay interacción grande, los efectos principales pierden sentido aislado**: conviene reportar las combinaciones.

:::figura[Propiedad de los efectos principales engañosos: en una aplicación de comida a domicilio, el descuento solo funciona con la entrega rápida y la interacción es tan grande como el efecto principal; el efecto principal del descuento, 1.5 puntos, describe mal ambos casos (0 y 3 puntos).]{componente="ABTestSimulator"}
```yaml
modo: multivariante
factores:
  - nombre: Descuento
    niveles: [No, Sí]
  - nombre: Entrega
    niveles: [Normal, Rápida]
tasas:
  - [0.1, 0.11]
  - [0.1, 0.14]
usuariosPorCelda: 20000
metrica: Pedido
```
:::

## Errores comunes

- **Correr la prueba con muy poco tráfico por combinación.** El margen de la interacción es igual al de los efectos principales, pero las interacciones suelen ser más pequeñas y quedan sin detectar.
- **Llamar "multivariante" a comparar muchas páginas completas sin estructura factorial**: se pierde la posibilidad de separar efectos y se multiplican las comparaciones.
- **Elegir la combinación ganadora con la mejor tasa observada** sin considerar los márgenes: con cuatro o más celdas, la mayor tasa observada tiende a sobrestimar su tasa real.

:::figura[Error del tráfico insuficiente: con 2000 usuarios por combinación, el margen de cada efecto es de un punto porcentual y la interacción de 0.45 puntos queda indistinguible de cero.]{componente="ABTestSimulator"}
```yaml
modo: multivariante
factores:
  - nombre: Título
    niveles: [Actual, Nuevo]
  - nombre: Botón
    niveles: [Gris, Verde]
tasas:
  - [0.05, 0.055]
  - [0.056, 0.07]
usuariosPorCelda: 2000
metrica: Registro
```
:::

## Conexiones

Una prueba multivariante es un [[disenos-factoriales|diseño factorial]] aplicado a una [[prueba-a-b]]. Sus estimadores son los [[efectos-principales-e-interacciones]] de un diseño $2^2$, y con muchos factores se recurre a [[disenos-factoriales-fraccionados]], aceptando confundir interacciones de orden alto. El problema de elegir la mejor de muchas combinaciones se relaciona con las comparaciones múltiples.

## Formulario

:::formula[Efecto principal del factor A]
$$
\hat{A} = \tfrac{1}{2}\big[(p_{21} + p_{22}) - (p_{11} + p_{12})\big]
$$

- $\hat{A}$: efecto principal estimado del factor $A$.
- $p_{ij}$: tasa observada con el nivel $i$ de $A$ y el nivel $j$ de $B$.
:::

:::formula[Efecto principal del factor B]
$$
\hat{B} = \tfrac{1}{2}\big[(p_{12} + p_{22}) - (p_{11} + p_{21})\big]
$$

- $\hat{B}$: efecto principal estimado del factor $B$.
- $p_{ij}$: las mismas tasas, agrupadas según el nivel $j$ de $B$.
:::

:::formula[Interacción]
$$
\widehat{AB} = \tfrac{1}{2}\big[(p_{22} - p_{21}) - (p_{12} - p_{11})\big]
$$

- $\widehat{AB}$: interacción estimada; $p_{ij}$: tasa de la combinación $(i, j)$.
- Es la mitad de la diferencia entre el efecto de $B$ con $A$ en nivel 2 y con $A$ en nivel 1.
:::

:::formula[Error estándar de cada efecto]
$$
\operatorname{EE} = \frac{1}{2}\sqrt{\sum_{i,j} \frac{p_{ij}(1 - p_{ij})}{n}}
$$

- $\operatorname{EE}$: error estándar, el mismo para $\hat{A}$, $\hat{B}$ y $\widehat{AB}$.
- $p_{ij}$: tasa de la combinación $(i, j)$; $n$: unidades por combinación.
- La suma recorre las cuatro combinaciones, con $i, j \in \{1, 2\}$.
:::

:::formula[Número de combinaciones]
$$
2^k
$$

- $k$: número de factores con dos niveles cada uno.
:::
