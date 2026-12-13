---
id: procesos-semi-markov
titulo: Procesos semi-Markov
titulo_en: Semi-Markov processes
alias:
  - proceso semimarkoviano
  - proceso de Markov de renovación
  - semi-Markov process
modulo: 10
submodulo: '10.4'
orden: 17
nivel: avanzado
prerrequisitos:
  - cadena-embebida
  - procesos-de-renovacion
etiquetas:
  - cadenas de Markov
  - tiempos de permanencia
  - procesos de renovación
  - fracción de tiempo
resumen: >
  Proceso que salta entre estados como una cadena de Markov pero permanece en cada estado un tiempo con
  cualquier distribución; a largo plazo pasa en i una fracción del tiempo proporcional a νᵢmᵢ.
formula: 'P(Y_{n+1} = j \mid Y_n = i) = P_{ij}, \qquad H \mid Y_n = i \sim F_i, \qquad p_i = \frac{\nu_i m_i}{\sum_j \nu_j m_j}'
visualizacion:
  componente: ContinuousMarkovViz
  parametros:
    modo: semi-markov
    estados:
      - Activo
      - Reposo
      - Carga
    saltos:
      - [0, 0.8, 0.2]
      - [0.9, 0, 0.1]
      - [1, 0, 0]
    permanencias:
      - ley: gamma
        media: 0.5
      - ley: uniforme
        media: 2
      - ley: constante
        media: 1.5
    horizonte: 150
referencias:
  - clave: ross-procesos
  - clave: karlin-taylor
publicado: true
---

## Intuición

Un teléfono celular alterna entre uso activo, reposo y carga. Las transiciones entre estados son razonablemente markovianas: desde el reposo, lo más probable es volver al uso y a veces ir a cargar. Pero las duraciones no son exponenciales. Una carga completa dura casi siempre lo mismo, hora y media; una sesión de uso rara vez dura segundos o muchas horas. Con duraciones así, el tiempo que falta depende del tiempo que ya pasó, y una cadena de tiempo continuo no sirve.

El proceso semi-Markov separa los dos ingredientes. La sucesión de estados visitados es una cadena de Markov de tiempo discreto, la cadena embebida. Y cada visita dura un tiempo con la distribución que corresponda a ese estado, sin ninguna restricción de forma. Si todas las duraciones son exponenciales se recupera una cadena de tiempo continuo; si hay un solo estado, un proceso de renovación.

La pregunta típica es qué fracción del tiempo se pasa en cada estado. La respuesta solo depende de dos cosas: con qué frecuencia se visita cada estado y cuánto dura en promedio cada visita. La forma de la distribución de las duraciones no importa para ese promedio.

## Definición

:::definicion[Proceso semi-Markov]
Sea $\{Y_n\}$ una cadena de Markov de tiempo discreto con matriz $\mathbf{P}$ ($P_{ii} = 0$) y sean $H_1, H_2, \dots$ tiempos de permanencia tales que, dado $Y_n = i$, $H_{n+1}$ tiene distribución $F_i$ con media $m_i$, independientemente del resto. Con $T_0 = 0$ y $T_n = H_1 + \cdots + H_n$, el proceso semi-Markov es
$$
X(t) = Y_n \quad \text{si } T_n \le t < T_{n+1}.
$$
:::

:::teorema[Fracción de tiempo de largo plazo]
Si $\{Y_n\}$ es irreducible y recurrente positiva con estacionaria $\boldsymbol{\nu}$ y las medias $m_i$ son finitas, la fracción del tiempo que $X$ pasa en el estado $i$ converge con probabilidad 1 a
$$
p_i = \frac{\nu_i m_i}{\sum_j \nu_j m_j}.
$$
:::

:::nota[Qué significa cada símbolo]
- $Y_n$: estado tras el salto $n$ (cadena embebida).
- $\mathbf{P}$, $P_{ij}$: matriz de saltos y probabilidad de ir de $i$ a $j$.
- $H_n$: duración de la visita número $n$.
- $F_i$: distribución de la permanencia en el estado $i$.
- $m_i$: duración media de una visita a $i$.
- $T_n$: instante del salto $n$.
- $X(t)$: estado en el instante $t$.
- $\boldsymbol{\nu}$, $\nu_i$: estacionaria de la cadena de saltos.
- $p_i$: fracción del tiempo en $i$ a largo plazo.
:::

## Cómo usar la visualización

La ficha recorre el diagrama de estados y abajo se dibuja la trayectoria en el tiempo, con escalones cuyas longitudes siguen la ley de cada estado. Las barras comparan la fracción de tiempo observada en cada estado con $\nu_i m_i / \sum_j \nu_j m_j$. El panel muestra la ley y la media de cada permanencia y la estacionaria de saltos.

Experimentos sugeridos:

- Observa que los escalones de Carga tienen siempre la misma longitud y los de Reposo varían entre 0 y 4 horas.
- Deja correr hasta el final y verifica que el teléfono pasa cerca de 63 % del tiempo en reposo, aunque Activo es el estado más visitado.

## Ejemplo

El teléfono salta con probabilidades: de Activo a Reposo 0.8 y a Carga 0.2; de Reposo a Activo 0.9 y a Carga 0.1; de Carga a Activo 1. Las duraciones medias son 0.5 horas activo (gamma), 2 horas en reposo (uniforme entre 0 y 4) y 1.5 horas cargando (constante).

1. Estacionaria de saltos: $\nu_R = 0.8\,\nu_A$, $\nu_C = 0.2\,\nu_A + 0.1\,\nu_R = 0.28\,\nu_A$, así que $\nu_A = 1/2.08 = 0.481$, $\nu_R = 0.385$, $\nu_C = 0.135$.
2. Pesos: $\nu_A m_A = 0.240$, $\nu_R m_R = 0.769$, $\nu_C m_C = 0.202$, con suma 1.212.
3. Fracciones de tiempo: $p_A = 0.198$, $p_R = 0.635$, $p_C = 0.167$.
4. Duración media de un ciclo entre saltos: $\sum_j \nu_j m_j = 1.21$ horas, así que hay en promedio $1/1.21 = 0.83$ saltos por hora.
5. Activo recibe 48 % de las visitas pero ocupa solo 20 % del tiempo.

:::figura[El ejemplo del teléfono: las fracciones de tiempo observadas se acercan a los valores teóricos 0.198, 0.635 y 0.167.]{componente="ContinuousMarkovViz"}
```yaml
modo: semi-markov
estados:
  - Activo
  - Reposo
  - Carga
saltos:
  - [0, 0.8, 0.2]
  - [0.9, 0, 0.1]
  - [1, 0, 0]
permanencias:
  - ley: gamma
    media: 0.5
  - ley: uniforme
    media: 2
  - ley: constante
    media: 1.5
horizonte: 500
semilla: 19
```
:::

## Propiedades

- **Insensibilidad.** Las fracciones de tiempo dependen de las leyes de permanencia solo a través de sus medias.
- **Casos particulares.** Con permanencias exponenciales es una cadena de Markov de tiempo continuo; con un solo estado que se repite, un proceso de renovación.
- **Renovaciones en cada visita.** Las entradas sucesivas a un estado fijo forman un proceso de renovación, lo que permite usar la teoría de renovación.
- **No es Markov en tiempo continuo.** Salvo con permanencias exponenciales, el futuro depende también del tiempo transcurrido en el estado actual; el par (estado, edad) sí es markoviano.

:::figura[Propiedad de insensibilidad: el mismo teléfono con permanencias exponenciales de las mismas medias tiene las mismas fracciones teóricas de tiempo, 0.198, 0.635 y 0.167, aunque los escalones se vean muy distintos.]{componente="ContinuousMarkovViz"}
```yaml
modo: semi-markov
estados:
  - Activo
  - Reposo
  - Carga
saltos:
  - [0, 0.8, 0.2]
  - [0.9, 0, 0.1]
  - [1, 0, 0]
permanencias:
  - ley: exponencial
    media: 0.5
  - ley: exponencial
    media: 2
  - ley: exponencial
    media: 1.5
horizonte: 500
semilla: 24
```
:::

## Errores comunes

- **Usar $\boldsymbol{\nu}$ como fracción de tiempo.** La estacionaria de saltos cuenta visitas; hay que pesarla por las duraciones medias.
- **Tratarlo como cadena de tiempo continuo.** Con permanencias no exponenciales, el tiempo restante en un estado depende de cuánto lleva ahí, y las ecuaciones de Kolmogorov no se aplican.
- **Creer que la forma de la permanencia cambia las fracciones de largo plazo.** Solo cambia la variabilidad de la trayectoria y la velocidad de convergencia, no el límite.

:::figura[Error común: visitas contra tiempo. Un horno industrial que alterna entre Calentando (gamma, media 3 horas) y Enfriando (constante, 1 hora) visita los dos estados por igual, pero pasa 75 % del tiempo calentando.]{componente="ContinuousMarkovViz"}
```yaml
modo: semi-markov
estados:
  - Calentando
  - Enfriando
saltos:
  - [0, 1]
  - [1, 0]
permanencias:
  - ley: gamma
    media: 3
  - ley: constante
    media: 1
horizonte: 150
```
:::

## Conexiones

Conserva la [[cadena-embebida]] de una [[cadenas-de-markov-de-tiempo-continuo|cadena de tiempo continuo]] pero cambia los [[tiempos-de-permanencia-exponenciales]] por leyes arbitrarias, y las visitas a cada estado forman [[procesos-de-renovacion]]. Su fracción de tiempo usa la [[distribucion-estacionaria]] de los saltos. La [[paradoja-de-la-inspeccion]] aparece cuando se observa el proceso en un instante fijo.

## Formulario

:::formula[Estructura]
$$
P(Y_{n+1} = j \mid Y_n = i) = P_{ij}, \qquad H_{n+1} \mid Y_n = i \sim F_i
$$

- $Y_n$: estado tras el salto $n$.
- $i$, $j$: estados.
- $P_{ij}$: probabilidad de saltar de $i$ a $j$.
- $H_{n+1}$: duración de la visita que empieza en el salto $n$.
- $F_i$: ley de la permanencia en $i$.
:::

:::formula[Trayectoria]
$$
T_n = H_1 + \cdots + H_n, \qquad X(t) = Y_n \ \text{si } T_n \le t < T_{n+1}
$$

- $T_n$: instante del salto $n$.
- $H_k$: duración de la visita $k$.
- $X(t)$: estado en el instante $t$.
- $Y_n$: estado tras el salto $n$.
:::

:::formula[Fracción de tiempo]
$$
p_i = \frac{\nu_i m_i}{\sum_j \nu_j m_j}, \qquad \boldsymbol{\nu}\mathbf{P} = \boldsymbol{\nu}
$$

- $p_i$: fracción de tiempo de largo plazo en $i$.
- $\nu_i$, $\boldsymbol{\nu}$: fracción de saltos hacia $i$ y su vector.
- $m_i$: duración media de una visita a $i$.
- $\mathbf{P}$: matriz de saltos.
:::

:::formula[Tasa de saltos]
$$
\frac{\text{saltos hasta } t}{t} \to \frac{1}{\sum_j \nu_j m_j}
$$

- $t$: tiempo transcurrido.
- $\nu_j$: fracción de saltos hacia $j$.
- $m_j$: duración media de una visita a $j$; $\sum_j \nu_j m_j$: duración media de una visita cualquiera.
:::
