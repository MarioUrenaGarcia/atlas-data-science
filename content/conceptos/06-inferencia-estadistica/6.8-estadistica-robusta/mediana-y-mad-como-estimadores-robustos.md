---
id: mediana-y-mad-como-estimadores-robustos
titulo: Mediana y MAD como estimadores robustos
titulo_en: Median and MAD as robust estimators
alias:
  - mediana y desviación absoluta mediana
  - MAD normalizada
modulo: 6
submodulo: '6.8'
orden: 6
nivel: intermedio
prerrequisitos:
  - punto-de-quiebre
etiquetas:
  - robustez
  - posición
  - escala
  - valores atípicos
resumen: >
  La mediana estima la posición y la MAD, multiplicada por 1.4826, la desviación estándar de una normal;
  ambas tienen punto de quiebre de 50 % y son el punto de partida de casi todo método robusto.
formula: '\hat{\sigma}_{\text{MAD}} = 1.4826\,\operatorname{mediana}_i\,|x_i - \operatorname{mediana}_j x_j|'
visualizacion:
  componente: RobustnessLab
  parametros:
    modo: contaminacion
    n: 40
    desplazamiento: 12
    escala: true
referencias:
  - clave: wasserman
  - clave: casella-berger
publicado: true
---

## Intuición

La media y la desviación estándar resumen bien datos normales y muy mal datos con errores: un solo peso mal capturado basta para inflar la desviación estándar y, con ella, cualquier conclusión que se apoye en ella. La mediana y la MAD son sus contrapartes robustas. La mediana es el valor del centro; la MAD es la mediana de las distancias de cada dato a la mediana, es decir, la distancia típica al centro.

Como la MAD de una normal no es igual a su desviación estándar, sino 0.6745 veces ella, se multiplica por $1/0.6745 = 1.4826$ para que estime lo mismo cuando los datos sí son normales. Con esa corrección, la pareja mediana y MAD sirve para estandarizar datos de forma robusta, para detectar atípicos (datos a más de 3 MAD normalizadas del centro) y como escala fija en los estimadores M.

## Definición

:::definicion[Mediana y MAD normalizada]
Para una muestra $x_1, \dots, x_n$ con mediana $\tilde{x} = \operatorname{mediana}_i x_i$,
$$
\text{MAD} = \operatorname{mediana}_i |x_i - \tilde{x}|,\qquad \hat{\sigma}_{\text{MAD}} = \frac{\text{MAD}}{\Phi^{-1}(3/4)} = 1.4826\,\text{MAD}.
$$
Si los datos son normales con desviación $\sigma$, $\hat{\sigma}_{\text{MAD}}$ converge a $\sigma$. El puntaje robusto de un dato es $z_i = (x_i - \tilde{x})/\hat{\sigma}_{\text{MAD}}$.
:::

:::nota[Qué significa cada símbolo]
- $x_i$: observación; $n$: tamaño de muestra; $\tilde{x}$: mediana muestral.
- $\text{MAD}$: desviación absoluta mediana; $\Phi^{-1}(3/4) = 0.6745$: cuantil 0.75 de la normal estándar.
- $\hat{\sigma}_{\text{MAD}}$: estimación robusta de la desviación estándar; $z_i$: puntaje robusto.
:::

## Cómo usar la visualización

La gráfica de abajo compara tres estimadores de escala conforme crece la fracción de pesos con error de captura: la desviación estándar, el rango intercuartílico entre 1.349 y la MAD normalizada. La línea punteada es la desviación real de los paquetes, 1 kg. Arriba se ven los pesos registrados, con los erróneos en ámbar.

Experimentos sugeridos:

1. Observar que la desviación estándar se aleja desde el primer paso, mientras la MAD casi no cambia hasta cerca del 50 %.
2. Ver dónde se rompe el rango intercuartílico: cerca del 25 %, cuando los errores alcanzan el cuartil superior.
3. Desactivar la comparación de escalas y comparar la mediana con la media en el mismo escenario.

## Ejemplo

Tiempos de reacción (ms): 310, 295, 330, 305, 320, 298, 1200 (el último, un participante distraído).

1. Ordenados: 295, 298, 305, 310, 320, 330, 1200; mediana $\tilde{x} = 310$.
2. Distancias a la mediana: 15, 12, 5, 0, 10, 20, 890; ordenadas: 0, 5, 10, 12, 15, 20, 890; MAD = 12.
3. $\hat{\sigma}_{\text{MAD}} = 1.4826 \times 12 = 17.8$ ms. La desviación estándar de los 7 datos es 336 ms, inflada por el 1200.
4. Puntaje robusto del 1200: $(1200 - 310)/17.8 = 50$; es claramente un atípico. Su puntaje z clásico es solo $(1200 - 437)/336 = 2.3$, porque el propio atípico infla la desviación.

:::figura[Posición con los mismos errores de 12 kg: la mediana se mantiene cerca de 10 kg hasta casi la mitad de contaminación y la media se va desde el principio.]{componente="RobustnessLab"}
```yaml
modo: contaminacion
n: 40
desplazamiento: 12
escala: false
```
:::

## Propiedades

- **Punto de quiebre de 50 %** para ambas, el máximo posible.
- **Eficiencia con datos normales:** 64 % para la mediana y solo 37 % para la MAD; por eso suelen usarse como punto de partida y no como estimación final.
- **Influencia acotada:** la de la mediana es un escalón; la de la MAD, también un escalón según el dato caiga dentro o fuera de $\tilde{x} \pm \text{MAD}$.
- **Equivariancia:** si los datos se multiplican por $a$ y se les suma $b$, la mediana se transforma igual y la MAD se multiplica por $|a|$.
- **Alternativas más eficientes:** los estimadores $Q_n$ y $S_n$ de Rousseeuw y Croux tienen 50 % de punto de quiebre y mayor eficiencia que la MAD.

:::figura[Veinte paquetes con errores de 12 kg: el comportamiento es el mismo con menos datos, aunque las curvas avanzan a saltos de 1/20.]{componente="RobustnessLab"}
```yaml
modo: contaminacion
n: 20
desplazamiento: 12
escala: true
```
:::

## Errores comunes

- **Olvidar el factor 1.4826.** La MAD sin normalizar subestima la desviación estándar de una normal en un tercio.
- **Detectar atípicos con puntajes z clásicos.** El atípico infla la desviación y se esconde a sí mismo; con la MAD no ocurre.
- **Usar la MAD como escala con datos muy discretos.** Si más de la mitad de los datos son iguales, la MAD vale 0.

:::figura[Errores de solo 3 kg: los pesos erróneos quedan cerca de los buenos y la MAD los incorpora poco a poco, sin saltos.]{componente="RobustnessLab"}
```yaml
modo: contaminacion
n: 40
desplazamiento: 3
escala: true
```
:::

## Conexiones

Alcanzan el máximo [[punto-de-quiebre]]; la MAD se estudió como medida descriptiva en [[desviacion-absoluta-mediana]]. Son la escala y el inicio del [[estimador-m-de-huber]] y de la [[funcion-bicuadrada-de-tukey]].

## Formulario

:::formula[Desviación absoluta mediana]
$$
\text{MAD} = \operatorname{mediana}_i |x_i - \tilde{x}|
$$

- $x_i$: datos; $\tilde{x}$: mediana muestral.
:::

:::formula[MAD normalizada]
$$
\hat{\sigma}_{\text{MAD}} = \frac{\text{MAD}}{\Phi^{-1}(3/4)} = 1.4826\,\text{MAD}
$$

- $\Phi^{-1}(3/4) = 0.6745$: cuantil 0.75 de la normal estándar; $\hat{\sigma}_{\text{MAD}}$: estimación robusta de $\sigma$.
:::

:::formula[Puntaje robusto]
$$
z_i = \frac{x_i - \tilde{x}}{\hat{\sigma}_{\text{MAD}}}
$$

- $z_i$: distancia robusta del dato $i$ al centro, en desviaciones.
:::

:::formula[Rango intercuartílico normalizado]
$$
\hat{\sigma}_{\text{RIC}} = \frac{Q_3 - Q_1}{1.349}
$$

- $Q_1$, $Q_3$: primer y tercer cuartil; $1.349$: rango intercuartílico de la normal estándar.
:::
